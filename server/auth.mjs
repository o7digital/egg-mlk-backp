import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { Pool } from 'pg';

let pool;
let auth;
export function getPool() {
  if (!pool) {
    if (!process.env.DEMO_AUTH_DATABASE_URL) throw new Error('DEMO_AUTH_DATABASE_URL is required');
    const url = new URL(process.env.DEMO_AUTH_DATABASE_URL);
    url.searchParams.set('sslmode', 'verify-full');
    pool = new Pool({ connectionString: url.href, max: 4, connectionTimeoutMillis: 10000, idleTimeoutMillis: 10000 });
    pool.on('error', error => console.error('Authentication database error', { code: error.code }));
  }
  return pool;
}

export function getAuth() {
  if (auth) return auth;
  if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) throw new Error('BETTER_AUTH_SECRET must contain at least 32 characters');
  const origin = process.env.AUTH_BASE_URL || (process.env.VERCEL ? 'https://gallo-giro-payroll-demo.vercel.app' : 'http://localhost:4173');
  auth = betterAuth({
    appName: 'Gallo Giro Payroll Archive', baseURL: origin, secret: process.env.BETTER_AUTH_SECRET, database: getPool(),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
    user: { modelName: 'demo_user', additionalFields: {
      role: { type: 'string', defaultValue: 'viewer', input: false },
      mustChangePassword: { type: 'boolean', defaultValue: true, input: false },
      temporaryPasswordExpiresAt: { type: 'date', required: false, input: false },
    } },
    session: { modelName: 'demo_session', expiresIn: 8 * 60 * 60, updateAge: 60 * 60, cookieCache: { enabled: false } },
    account: { modelName: 'demo_account' }, verification: { modelName: 'demo_verification' },
    advanced: {
      cookiePrefix: 'gallo-giro', useSecureCookies: origin.startsWith('https://'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      ipAddress: { ipAddressHeaders: ['x-gallo-client-ip'] },
    },
    rateLimit: { enabled: true, storage: 'database', modelName: 'demo_rate_limit', window: 60, max: 100,
      customRules: { '/sign-in/email': { window: 60, max: 10 }, '/change-password': { window: 60, max: 5 } } },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path === '/sign-in/email' && typeof ctx.body?.email === 'string') {
          ctx.body.email = ctx.body.email.trim().toLowerCase();
          const result = await getPool().query('SELECT "mustChangePassword", "temporaryPasswordExpiresAt" FROM demo_user WHERE email = $1', [ctx.body.email]);
          const user = result.rows[0];
          if (user?.mustChangePassword && user.temporaryPasswordExpiresAt && new Date(user.temporaryPasswordExpiresAt) < new Date()) {
            throw new APIError('UNAUTHORIZED', { message: 'Invalid or expired credentials. Contact your administrator.' });
          }
        }
        if (ctx.path === '/change-password' && ctx.body?.newPassword === ctx.body?.currentPassword) throw new APIError('BAD_REQUEST', { message: 'Choose a different password.' });
      }),
      after: createAuthMiddleware(async ctx => {
        if (ctx.path === '/change-password' && ctx.context.returned?.user?.id) {
          await ctx.context.internalAdapter.updateUser(ctx.context.returned.user.id, { mustChangePassword: false, temporaryPasswordExpiresAt: null });
          await audit(ctx.context.returned.user.id, 'password_changed');
        }
        if (ctx.path === '/sign-in/email' && ctx.context.newSession) await audit(ctx.context.newSession.user.id, 'signed_in');
      }),
    },
    logger: { level: 'error' },
  });
  return auth;
}
export async function audit(userId, action) {
  await getPool().query('INSERT INTO demo_audit (user_id, action) VALUES ($1, $2)', [userId, action]);
}
