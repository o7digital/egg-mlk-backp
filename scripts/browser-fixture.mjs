import { randomBytes } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
process.loadEnvFile('.env.local');
const { getAuth, getPool } = await import('../server/auth.mjs');
const pool = getPool();
let previous = [];
try { previous = JSON.parse(await readFile('.local/browser-users.json', 'utf8')); } catch { /* No prior fixtures. */ }
for (const user of previous) {
  if (!user.email.endsWith('@example.invalid')) throw new Error('Refusing to remove a non-test account');
  await pool.query('DELETE FROM demo_session WHERE "userId"=$1', [user.id]);
  await pool.query('DELETE FROM demo_account WHERE "userId"=$1', [user.id]);
  await pool.query('DELETE FROM demo_audit WHERE user_id=$1', [user.id]);
  await pool.query('DELETE FROM demo_user WHERE id=$1 AND email=$2', [user.id, user.email]);
}
await pool.query('DELETE FROM demo_rate_limit WHERE key LIKE $1', ['%127.0.0.1%']);
if (process.argv.includes('--cleanup')) {
  await unlink('.local/browser-users.json').catch(() => {});
  await unlink('.local/browser-storage.json').catch(() => {});
  console.log('Browser verification accounts and session files removed.');
} else {
  const context = await getAuth().$context;
  const users = [];
  for (const role of ['viewer', 'super_admin']) {
    const password = randomBytes(18).toString('base64url') + '!7a';
    const user = await context.internalAdapter.createUser({ name: 'Browser verification', email: 'browser-' + randomBytes(8).toString('hex') + '@example.invalid', emailVerified:false, role, mustChangePassword:role==='viewer', temporaryPasswordExpiresAt:role==='viewer'?new Date(Date.now()+86400000):null });
    await context.internalAdapter.linkAccount({ userId:user.id, accountId:user.id, providerId:'credential', password:await context.password.hash(password) });
    users.push({...user,password});
  }
  await writeFile('.local/browser-users.json',JSON.stringify(users),{mode:0o600});
  console.log('Two isolated browser verification accounts ready.');
}
await pool.end();
