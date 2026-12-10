# Verification — private demo, December 9, 2026

## Verified locally

- `npm run check`: all browser, server and test scripts pass syntax checks.
- `npm test`: seven integration tests pass against the real auth store. They cover anonymous access, closed registration, CSRF/origin validation, forced password change, weak/incorrect passwords, role restrictions, forged cookies, filtered server exports, administrator password reset, session revocation, expired temporary credentials and database-backed rate limiting.
- Firefox: all three requested accounts sign in with the expected role and are redirected to the mandatory password change. Their temporary passwords remain unchanged for delivery.
- Firefox: an isolated test viewer completes password change, sees eight employee records, cannot access administration, signs out, and remains signed out after browser Back.
- Firefox: an isolated test administrator opens System setup, sees the account list, resets a test user's password and dismisses the one-time credential. HTTPS cookie flags are also checked when running against production.
- Login and System setup checked at 1440px and 390px with no horizontal page overflow; screenshots inspected.
- The fifteen existing payroll scenario groups pass with an authenticated Firefox session: both periods, all eight profiles, restaurant/name/ID filters, empty results, CSV content and filtered scope, final delivery and disconnect/reconnect simulations, retained history, drawer Close/Escape, desktop/mobile layouts, no JavaScript errors or failed application requests.
- `npm audit` after installation: zero known vulnerabilities in the resolved dependencies.
- Both earlier static deployment URLs tested redirect to Vercel authentication rather than exposing the old demo anonymously.

## Production delivery

- Project: `olivier-steineur/gallo-giro-payroll-demo`.
- Public entry: https://gallo-giro-payroll-demo.vercel.app.
- Updated authenticated production deployment and post-deploy browser verification: pending this delivery.

## Boundaries

- Real authentication only. Payroll fixtures remain fictional; there is no Windows, SQL Server or NCR connection.
- System setup is a planning screen. Connection fields are disabled and no SQL password is collected or saved.
- CSV downloads and contents are verified; Microsoft Excel desktop is not exercised.
- Browser coverage: Firefox at desktop and mobile viewport sizes, not a physical phone.
- No automated email or password-reset email service is configured. Super administrators can reset other accounts; recovering the sole super administrator requires the operator.
- Authentication uses a dedicated free Neon Postgres resource. SQL Server migration and Windows operations require the separate work described in WINDOWS_SERVER_PLAN.md.
