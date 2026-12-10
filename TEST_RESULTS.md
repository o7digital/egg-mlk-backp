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
- Target: production. Status: READY. Commit: `aa7f711`. Deployment: `dpl_57DkSr3qszouvTp8aTdA7r8KUxio`, https://gallo-giro-payroll-demo-5mzqiswm0-olivier-steineur.vercel.app. One Node.js 24 function deployed in iad1; Vercel reports a 0ms build step for the uploaded prebuilt output.
- Public entry redirects anonymous visitors to Sign in; direct requests for payroll data, exports, account administration and the previous public fixture URL return 401.
- All five authentication browser scenario groups passed on the public production URL in a fresh Firefox context without Vercel authentication: responsive login, JavaScript-disabled fail-closed behavior, all three real accounts/roles, mandatory password change and viewer isolation, super administrator setup/reset and cookie flags. The fifteen payroll scenario groups also passed in an authenticated production session.
- First production verification found a form initialization race. Both forms now declare POST and keep submit disabled until their event handlers are installed. A regression check covers disabled JavaScript. All three temporary credentials were rotated and all earlier sessions revoked before final successful verification; the private delivery file contains the replacement credentials.
- Public build inspected: no static dashboard, no public payroll fixture and no private credential artifacts. Credential values were not committed to Git.
- Post-deploy error-log scan returned no error logs. External monitoring/drains were not configured as part of this demo.
- Temporary browser verification accounts and their sessions were removed after testing. Final account state is the three requested accounts, including one super administrator, each awaiting the first password change. The delivery file is restricted to its owner (mode 0600).

## Boundaries

- Real authentication only. Payroll fixtures remain fictional; there is no Windows, SQL Server or NCR connection.
- System setup is a planning screen. Connection fields are disabled and no SQL password is collected or saved.
- CSV downloads and contents are verified; Microsoft Excel desktop is not exercised.
- Browser coverage: Firefox at desktop and mobile viewport sizes, not a physical phone.
- No automated email or password-reset email service is configured. Super administrators can reset other accounts; recovering the sole super administrator requires the operator.
- Authentication uses a dedicated free Neon Postgres resource. SQL Server migration and Windows operations require the separate work described in WINDOWS_SERVER_PLAN.md.
