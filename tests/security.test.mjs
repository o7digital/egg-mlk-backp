import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
try { process.loadEnvFile('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { handler } = await import('../server/app.mjs');
const { getAuth, getPool } = await import('../server/auth.mjs');

test('Authentication and authorization boundaries', async t => {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  process.env.AUTH_BASE_URL = origin;
  const auth = getAuth(), pool = getPool(), context = await auth.$context;
  const created = [];
  const makeClient = () => {
    const cookies = new Map();
    return async (path, data, extraHeaders = {}, method) => {
      const headers = { ...extraHeaders };
      if (cookies.size) headers.cookie = [...cookies].map(([key,value]) => key + '=' + value).join('; ');
      if (data !== undefined) { headers['content-type'] = 'application/json'; headers.origin ??= origin; }
      const response = await fetch(origin + path, { method: method || (data === undefined ? 'GET' : 'POST'), headers, body: data === undefined ? undefined : JSON.stringify(data), redirect: 'manual' });
      for (const cookie of response.headers.getSetCookie()) {
        const [key, ...values] = cookie.split(';')[0].split('=');
        if (values.join('=')) cookies.set(key, values.join('=')); else cookies.delete(key);
      }
      return response;
    };
  };
  async function createUser(role, mustChangePassword) {
    const password = randomBytes(18).toString('base64url') + '!7a';
    const user = await context.internalAdapter.createUser({ name: 'Security verification', email: 'verification-' + randomBytes(8).toString('hex') + '@example.invalid', emailVerified: false, role, mustChangePassword, temporaryPasswordExpiresAt: mustChangePassword ? new Date(Date.now() + 86400000) : null });
    created.push(user.id);
    await context.internalAdapter.linkAccount({ userId: user.id, accountId: user.id, providerId: 'credential', password: await context.password.hash(password) });
    return { ...user, password };
  }
  const viewer = await createUser('viewer', true), admin = await createUser('super_admin', false);
  const anon = makeClient(), member = makeClient(), owner = makeClient();
  const newPassword = randomBytes(18).toString('base64url') + '!8b';
  try {
    await pool.query('DELETE FROM demo_rate_limit WHERE key LIKE $1', ['%127.0.0.1%']);
    await t.test('anonymous requests cannot retrieve the dashboard, fixtures, export or administration', async () => {
      for (const path of ['/', '/index.html', '/system-setup']) {
        const response = await anon(path); assert.equal(response.status, 303); assert.equal(response.headers.get('location'), '/login.html');
      }
      for (const path of ['/api/demo-data', '/api/export', '/api/admin/users', '/assets/demo-data.js', '/server/fixtures.mjs', '/server/views/dashboard.html']) {
        const response = await anon(path); assert.equal(response.status, 401, path); assert.ok(!(await response.text()).includes('Maria Torres'));
      }
      const response = await anon('/login.html'); assert.equal(response.status, 200); assert.match(response.headers.get('cache-control'), /no-store/); assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
      const html = await response.text(); assert.match(html, /method="post"/); assert.match(html, /id="auth-submit"[^>]*disabled/);
    });
    await t.test('open registration, role assignment endpoints and cross-site requests are refused', async () => {
      assert.equal((await anon('/api/auth/sign-up/email', { email:'outsider@example.invalid', password:newPassword, name:'Outsider', role:'super_admin' })).status, 404);
      assert.equal((await anon('/api/auth/update-user', {role:'super_admin'})).status, 404);
      assert.equal((await anon('/api/auth/sign-in/email', {email:viewer.email,password:viewer.password}, {origin:'https://untrusted.example'})).status, 403);
    });
    await t.test('temporary credentials require a password change before any payroll or administration access', async () => {
      const response = await member('/api/auth/sign-in/email', {email:viewer.email.toUpperCase(),password:viewer.password}); assert.equal(response.status, 200);
      assert.match(response.headers.get('set-cookie'), /HttpOnly/i); assert.match(response.headers.get('set-cookie'), /SameSite=Lax/i);
      assert.equal((await member('/')).headers.get('location'), '/change-password.html');
      assert.equal((await member('/api/demo-data')).status, 403);
      assert.equal((await member('/api/export')).status, 403);
      assert.equal((await member('/api/admin/users')).status, 403);
      assert.equal((await member('/api/auth/change-password', {currentPassword:viewer.password,newPassword:viewer.password})).status, 400);
      assert.equal((await member('/api/auth/change-password', {currentPassword:viewer.password,newPassword:'short'})).status, 400);
      assert.equal((await member('/api/auth/change-password', {currentPassword:'incorrect-password',newPassword})).status, 400);
      assert.equal((await member('/api/auth/change-password', {currentPassword:viewer.password,newPassword,revokeOtherSessions:true})).status, 200);
      const session = await (await member('/api/session')).json(); assert.equal(session.user.mustChangePassword, false); assert.equal(session.user.role, 'viewer');
    });
    await t.test('a signed-in viewer can read filtered payroll exports but cannot administer accounts', async () => {
      assert.equal((await member('/')).status, 200);
      assert.equal((await (await member('/api/demo-data')).json()).length, 8);
      const response = await member('/api/export?period=previous&location=Site%2001&search=E-101'); assert.equal(response.status, 200);
      const lines = (await response.text()).split('\r\n'); assert.equal(lines.length, 2); assert.match(lines[1], /1848.00/);
      assert.equal((await member('/api/export?period=invalid')).status, 400);
      assert.equal((await member('/api/admin/users')).status, 403);
      assert.equal((await member('/api/admin/reset-password', {userId:admin.id,role:'super_admin'})).status, 403);
      assert.equal((await member('/system-setup')).status, 403);
      assert.equal((await anon('/api/demo-data', undefined, {cookie:'gallo-giro.session_token=forged'})).status, 401);
    });
    await t.test('super administrators can inspect accounts and reset credentials, revoking previous sessions', async () => {
      assert.equal((await owner('/api/auth/sign-in/email', {email:admin.email,password:admin.password})).status, 200);
      const accounts = await (await owner('/api/admin/users')).json();
      assert.equal(accounts.users.find(user=>user.id===admin.id).role, 'super_admin');
      for (const user of accounts.users) { assert.equal(user.password, undefined); assert.equal(user.token, undefined); }
      assert.equal((await owner('/system-setup')).status, 200);
      assert.equal((await owner('/api/admin/reset-password', {userId:admin.id})).status, 400);
      const response = await owner('/api/admin/reset-password', {userId:viewer.id}); assert.equal(response.status, 200);
      const reset = await response.json(); assert.ok(reset.temporaryPassword.length >= 24); assert.ok(new Date(reset.expiresAt)>new Date());
      assert.equal((await member('/api/demo-data')).status, 401);
      const retry = makeClient();
      assert.equal((await retry('/api/auth/sign-in/email', {email:viewer.email,password:newPassword})).status, 401);
      assert.equal((await retry('/api/auth/sign-in/email', {email:viewer.email,password:reset.temporaryPassword})).status, 200);
      assert.equal((await retry('/api/demo-data')).status, 403);
      await pool.query('UPDATE demo_user SET "temporaryPasswordExpiresAt" = NOW() - INTERVAL \'1 day\' WHERE id=$1', [viewer.id]);
      assert.equal((await makeClient()('/api/auth/sign-in/email', {email:viewer.email,password:reset.temporaryPassword})).status, 401);
      assert.equal((await owner('/api/auth/sign-out', {})).status, 200);
      assert.equal((await owner('/api/admin/users')).status, 401);
    });
    await t.test('repeated invalid sign-in attempts are throttled with persistent database counters', async () => {
      let limited = false;
      for (let i=0; i<12; i++) {
        const response = await anon('/api/auth/sign-in/email', {email:'unknown@example.invalid',password:'incorrect-password'});
        if (response.status === 429) { limited = true; break; }
        assert.equal(response.status, 401);
      }
      assert.ok(limited);
    });
  } finally {
    for (const id of created) {
      await pool.query('DELETE FROM demo_session WHERE "userId"=$1', [id]);
      await pool.query('DELETE FROM demo_account WHERE "userId"=$1', [id]);
      await pool.query('DELETE FROM demo_audit WHERE user_id=$1', [id]);
      await pool.query('DELETE FROM demo_user WHERE id=$1', [id]);
    }
    await pool.query('DELETE FROM demo_rate_limit WHERE key LIKE $1', ['%127.0.0.1%']);
    await new Promise(resolve=>server.close(resolve));
    await pool.end();
  }
});
