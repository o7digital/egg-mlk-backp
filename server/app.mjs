import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { getAuth, getPool, audit } from './auth.mjs';
import { base } from './fixtures.mjs';

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const dashboard = new URL('./views/dashboard.html', import.meta.url);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const authPaths = new Set(['/api/auth/sign-in/email', '/api/auth/sign-out', '/api/auth/get-session', '/api/auth/change-password', '/api/auth/ok']);
const publicFiles = new Set(['/login.html', '/change-password.html', '/assets/styles.css', '/assets/auth.js', '/assets/app.js', '/assets/system-setup.js', '/brand/el-gallo-giro-logo.png']);
export const securityHeaders = {
  'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); }
function redirect(res, path) { res.writeHead(303, { Location: path }); res.end(); }
async function session(req) { return getAuth().api.getSession({ headers: fromNodeHeaders(req.headers) }); }
async function body(req) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 4096) throw new Error('BODY_TOO_LARGE'); }
  return JSON.parse(text || '{}');
}
function csv(params) {
  const period = params.get('period') || 'current', location = params.get('location') || 'All', view = params.get('view') || 'employees';
  if (!['current', 'previous'].includes(period) || !['All', 'Site 01', 'Site 02', 'Site 03'].includes(location) || !['overview','employees','timekeeping','exceptions'].includes(view)) throw new Error('INVALID_FILTER');
  const search = (params.get('search') || '').trim().toLowerCase().slice(0, 200);
  const records = base.map((row, i) => {
    let [id, name, site, job, reg, ot, rate, flag] = row;
    if (period === 'previous') { reg -= i % 3 + 2; ot = Math.max(0, ot - 1); flag = i === 5 ? 1 : 0; }
    return { id, name, site, job, reg, ot, flag, pay: reg * rate + ot * rate * 1.5 };
  }).filter(r => (location === 'All' || r.site === location) && (!search || (r.name + ' ' + r.id + ' ' + r.job).toLowerCase().includes(search)) && (view !== 'exceptions' || r.flag));
  return ['Employee ID,Employee,Restaurant,Job,Regular hours,Overtime hours,Reported payroll cost USD,Review', ...records.map(r => [r.id, r.name, r.site, r.job, r.reg, r.ot, r.pay.toFixed(2), r.flag ? 'Review' : 'No flag'].map(v => '"' + String(v).replaceAll('"', '""') + '"').join(','))].join('\r\n');
}

export async function handler(req, res) {
  for (const [key, value] of Object.entries(securityHeaders)) res.setHeader(key, value);
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const params = new URL(req.url, 'http://localhost').searchParams;
    // Vercel overwrites x-real-ip. Direct Node connections use the socket address.
    req.headers['x-gallo-client-ip'] = process.env.VERCEL ? String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim() : req.socket?.remoteAddress || 'local';
    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return json(res, 405, { error: 'Method not allowed' });
    if (Number(req.headers['content-length'] || 0) > 8192) return json(res, 413, { error: 'Request too large' });
    if (req.method === 'POST') {
      const expectedOrigin = process.env.AUTH_BASE_URL || (process.env.VERCEL ? 'https://gallo-giro-payroll-demo.vercel.app' : 'http://localhost:4173');
      if (req.headers.origin !== expectedOrigin || !String(req.headers['content-type']).startsWith('application/json')) return json(res, 403, { error: 'Invalid request origin or content type' });
    }
    if (path.startsWith('/api/auth/')) {
      if (!authPaths.has(path)) return json(res, 404, { error: 'Not found' });
      return await toNodeHandler(getAuth())(req, res);
    }
    if (publicFiles.has(path) && ['GET', 'HEAD'].includes(req.method)) {
      const file = resolve(publicRoot, '.' + path);
      if (!file.startsWith(resolve(publicRoot) + sep) || !(await stat(file)).isFile()) return json(res, 404, { error: 'Not found' });
      res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
      return res.end(req.method === 'HEAD' ? undefined : await readFile(file));
    }
    const dashboardPath = ['/', '/index.html', '/system-setup'].includes(path);
    const current = await session(req);
    if (!current) return dashboardPath ? redirect(res, '/login.html') : json(res, 401, { error: 'Sign in required' });
    const user = current.user;
    if (path === '/api/session') return json(res, 200, { user: { id: user.id, email: user.email, name: user.name, role: user.role, mustChangePassword: user.mustChangePassword } });
    if (user.mustChangePassword) return dashboardPath ? redirect(res, '/change-password.html') : json(res, 403, { error: 'PASSWORD_CHANGE_REQUIRED' });
    if (dashboardPath && ['GET','HEAD'].includes(req.method)) {
      if (path === '/system-setup' && user.role !== 'super_admin') return json(res, 403, { error: 'Super administrator access required' });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(req.method === 'HEAD' ? undefined : await readFile(dashboard));
    }
    if (path === '/api/demo-data' && req.method === 'GET') return json(res, 200, base);
    if (path === '/api/export' && req.method === 'GET') {
      const content = csv(params);
      await audit(user.id, 'csv_exported');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="gallo-giro-payroll-DEMO.csv"' });
      return res.end(content);
    }
    if (path.startsWith('/api/admin/')) {
      if (user.role !== 'super_admin') return json(res, 403, { error: 'Super administrator access required' });
      if (path === '/api/admin/users' && req.method === 'GET') {
        const result = await getPool().query('SELECT id, name, email, role, "mustChangePassword", "temporaryPasswordExpiresAt" FROM demo_user ORDER BY name');
        return json(res, 200, { users: result.rows });
      }
      if (path === '/api/admin/reset-password' && req.method === 'POST') {
        const input = req.body && typeof req.body === 'object' ? req.body : await body(req);
        if (typeof input.userId !== 'string' || input.userId.length > 100 || input.userId === user.id) return json(res, 400, { error: 'Select another demo user. Use Change password for your own account.' });
        const password = randomBytes(18).toString('base64url') + '!7a', expiresAt = new Date(Date.now() + 7 * 86400000);
        const hash = await (await getAuth().$context).password.hash(password);
        const client = await getPool().connect();
        try {
          await client.query('BEGIN');
          const changed = await client.query('UPDATE demo_user SET "mustChangePassword" = true, "temporaryPasswordExpiresAt" = $2, "updatedAt" = NOW() WHERE id = $1 RETURNING email', [input.userId, expiresAt]);
          if (!changed.rowCount) { await client.query('ROLLBACK'); return json(res, 404, { error: 'User not found' }); }
          await client.query('UPDATE demo_account SET password = $2, "updatedAt" = NOW() WHERE "userId" = $1 AND "providerId" = $3', [input.userId, hash, 'credential']);
          await client.query('DELETE FROM demo_session WHERE "userId" = $1', [input.userId]);
          await client.query('INSERT INTO demo_audit (user_id, action) VALUES ($1, $2)', [user.id, 'temporary_password_reset']);
          await client.query('COMMIT');
          return json(res, 200, { email: changed.rows[0].email, temporaryPassword: password, expiresAt });
        } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
      }
    }
    return json(res, 404, { error: 'Not found' });
  } catch (error) {
    if (res.headersSent) return res.end();
    if (error.message === 'INVALID_FILTER') return json(res, 400, { error: 'Invalid export filters' });
    if (error instanceof SyntaxError || error.message === 'BODY_TOO_LARGE') return json(res, 400, { error: 'Invalid request' });
    console.error('Request failed', { code: error.code || 'SERVICE_ERROR' });
    return json(res, 503, { error: 'Service temporarily unavailable. Please try again.' });
  }
}
