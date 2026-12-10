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

## Deployment

- Dedicated Vercel project: `olivier-steineur/gallo-giro-payroll-demo`.
- `vercel build --prod --scope olivier-steineur`: passed with the supplied static configuration.
- Public URL and production browser verification: pending delivery.

## Limits

- Only fictional fixtures are included. No live NCR, SQL Server, authentication, backup or payroll integration is implemented or tested.
- CSV structure and downloaded contents were verified; opening the file in desktop Microsoft Excel was not tested. This is CSV, not XLSX.
- Simulated connection/archive status is held in browser memory and resets on reload.
- Browser checks cover Firefox desktop and a 390px viewport, not a physical phone or other browser engines.
