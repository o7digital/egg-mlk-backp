# Demo verification — December 9, 2026

## Local checks

- Environment: Node.js 26.5.1; no application dependencies installed.
- `npm run check`: passed for both browser scripts and the local HTTP server.
- Actual local URL: `http://localhost:4173`, opened in Firefox on macOS.
- Automated browser verification: 15 scenario groups passed in a fresh Playwright Firefox context against the running server.
- HTTP: index and all three assets returned 200; JavaScript MIME types verified.
- Overview: four KPIs and three restaurant totals verified. Current period: $12,587.50, 631 paid hours, 21 overtime hours, eight employees. Previous period: $11,991.50, 603 paid hours, 16 overtime hours, eight employees.
- Employee details: all eight employees opened in both periods; regular/overtime hours, hourly rates, reported amounts, active/former status and both historical periods verified. Close button and Escape verified.
- Employees, Timekeeping and Review queue: both periods, all restaurants and each individual restaurant, table values, name/ID search, and no-results states verified.
- CSV downloads: selected period + restaurant + employee ID, no-results export, and review-only export verified against the displayed records. Quoted columns, numeric amounts and CRLF line endings parsed successfully.
- Archive simulation: final delivery, NCR disconnect, retry while disconnected, retained access to former employee history, and reconnect verified. The UI explicitly identifies the connection as simulated.
- Layout: all five navigation views and the employee drawer checked at 1440px and 390px. No horizontal page overflow; wide tables scroll within their container. Desktop and mobile screenshots inspected.
- Browser: no JavaScript errors, console errors or failed network requests.
- Branding update: the exact `public/brand/el-gallo-giro-logo.png` asset from `o7digital/egg-planner` replaces the menu monogram. The copied file's SHA-256 matches the source. The image loads at its original 406×251 resolution, keeps its aspect ratio and fits the viewport at both tested sizes. Local and production browser checks include the logo.

## Deployment

- Dedicated Vercel project: `olivier-steineur/gallo-giro-payroll-demo`.
- `vercel build --prod --scope olivier-steineur`: passed with the supplied static configuration.
- Production URL: https://gallo-giro-payroll-demo.vercel.app (HTTP 200 without authentication).
- Target: production. Status: READY. Framework: Other / static HTML, CSS and JavaScript. Vercel reports a 0ms build step for the uploaded static output.
- Tested deployment: `dpl_EGDsw6jLtEB4ixHZgEwjHAocjJiJ`, https://gallo-giro-payroll-demo-6e7mptnc3-olivier-steineur.vercel.app. Application source commit: `1c8fba1`.
- Built output contains exactly the five public files, including the logo; build and public production checksums match their source files. The logo returns HTTP 200 with `image/png`. No private project or environment files are included in that output.
- The same 15 browser scenario groups passed against the public production URL in a fresh Firefox context without Vercel authentication or a protection bypass. This includes both periods, all employee profiles, filters, CSV downloads, NCR simulation, all five screens at 1440px/390px, and no browser errors or failed requests.
- Public production URL also opened explicitly in the macOS Firefox application; production mobile screenshot inspected.
- GitHub remote: https://github.com/o7digital/egg-mlk-backp, delivery branch `codex/gallo-giro-payroll-demo`. The new Vercel project is connected to this repository.
- Post-deploy error scan: `vercel logs ... --level error --since 1h` returned no logs. This is a static site with no server functions. Persistent monitoring and drains were not configured as part of the demo.

## Limits

- Only fictional fixtures are included. No live NCR, SQL Server, authentication, backup or payroll integration is implemented or tested.
- CSV structure and downloaded contents were verified; opening the file in desktop Microsoft Excel was not tested. This is CSV, not XLSX.
- Simulated connection/archive status is held in browser memory and resets on reload.
- Browser checks cover Firefox desktop and a 390px viewport, not a physical phone or other browser engines.
