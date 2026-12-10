import { randomBytes } from 'node:crypto';
import { readFile, writeFile, mkdir, chmod } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
try { process.loadEnvFile('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
await chmod('.env.local', 0o600);
await mkdir('.local', { recursive: true, mode: 0o700 });
if (!process.env.BETTER_AUTH_SECRET) {
  let secret;
  try { secret = await readFile('.local/development-auth-secret', 'utf8'); } catch { secret = randomBytes(48).toString('base64url'); }
  process.env.BETTER_AUTH_SECRET = secret.trim();
  await writeFile('.local/development-auth-secret', secret, { mode: 0o600 });
  await writeFile('.env.local', '\nBETTER_AUTH_SECRET=' + secret.trim() + '\n', { flag: 'a', mode: 0o600 });
}
try { await readFile('.local/production-auth-secret'); } catch { await writeFile('.local/production-auth-secret', randomBytes(48).toString('base64url'), { mode: 0o600 }); }
const { getAuth, getPool } = await import('../server/auth.mjs');
const { getMigrations } = await import('better-auth/db/migration');
const auth = getAuth();
await (await getMigrations(auth.options)).runMigrations();
await getPool().query('CREATE TABLE IF NOT EXISTS demo_audit (id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, action TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
const context = await auth.$context;
const accounts = JSON.parse(await readFile(process.env.DEMO_ACCOUNTS_FILE || '.local/accounts.json', 'utf8'));
const created = [];
for (const account of accounts) {
  const existing = await getPool().query('SELECT id FROM demo_user WHERE email = $1', [account.email]);
  if (existing.rowCount) { console.log('Existing account kept: ' + account.email); continue; }
  const password = randomBytes(18).toString('base64url') + '!7a';
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  const user = await context.internalAdapter.createUser({ ...account, emailVerified: false, mustChangePassword: true, temporaryPasswordExpiresAt: expiresAt });
  await context.internalAdapter.linkAccount({ userId: user.id, accountId: user.id, providerId: 'credential', password: await context.password.hash(password) });
  created.push({ ...account, password, expiresAt });
  console.log('Account created: ' + account.email + ' (' + account.role + ')');
}
if (created.length) {
  const file = join(homedir(), 'Downloads', 'Gallo_Giro_Demo_Acces_Temporaires.txt');
  let previous = '';
  try { previous = await readFile(file, 'utf8'); } catch { /* First provisioning. */ }
  const contents = created.map(user => [user.name, 'Email: ' + user.email, 'Role: ' + user.role, 'Temporary password: ' + user.password, 'Valid until: ' + user.expiresAt.toISOString(), 'Password change required before accessing the demo.'].join('\n')).join('\n\n');
  await writeFile(file, (previous ? previous + '\n\n' : 'Gallo Giro private demo\nhttps://gallo-giro-payroll-demo.vercel.app\n\n') + contents + '\n', { mode: 0o600 });
  await chmod(file, 0o600);
  console.log('Temporary credentials saved privately: ' + file);
}
await getPool().end();
