const { firefox, expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const url = process.env.DEMO_URL || 'http://localhost:4173';
const label = process.env.DEMO_LABEL || 'local';
const cases = [];
const errors = [];
const failedRequests = [];
const checkpoints = name => { cases.push(name); console.log(`PASS ${name}`); };
const expected = {
  current: [
    ['E-101', 'Maria Torres', 'Site 01', 80, 5, 22, 1925, false],
    ['E-102', 'Daniel Rivera', 'Site 01', 78, 2, 19, 1539, false],
    ['E-103', 'Elena Cruz', 'Site 02', 72, 0, 18, 1296, true],
    ['E-104', 'Luis Reyes', 'Site 02', 80, 7, 20, 1810, false],
    ['E-105', 'Sofia Morales', 'Site 03', 80, 3, 23, 1943.5, false],
    ['E-106', 'Andres Flores', 'Site 03', 64, 0, 17.5, 1120, true],
    ['E-107', 'Isabel Vega', 'Site 01', 76, 0, 18.5, 1406, false],
    ['E-108', 'Marco Ruiz', 'Site 02', 80, 4, 18, 1548, false]
  ],
  previous: [
    ['E-101', 'Maria Torres', 'Site 01', 78, 4, 22, 1848, false],
    ['E-102', 'Daniel Rivera', 'Site 01', 75, 1, 19, 1453.5, false],
    ['E-103', 'Elena Cruz', 'Site 02', 68, 0, 18, 1224, false],
    ['E-104', 'Luis Reyes', 'Site 02', 78, 6, 20, 1740, false],
    ['E-105', 'Sofia Morales', 'Site 03', 77, 2, 23, 1840, false],
    ['E-106', 'Andres Flores', 'Site 03', 60, 0, 17.5, 1050, true],
    ['E-107', 'Isabel Vega', 'Site 01', 74, 0, 18.5, 1369, false],
    ['E-108', 'Marco Ruiz', 'Site 02', 77, 3, 18, 1467, false]
  ]
};
const money = n => n.toLocaleString('en-US', {style:'currency', currency:'USD'});
let browser;
(async () => {
  browser = await firefox.launch({headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,storageState:'.local/browser-storage.json'});
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => {if(e.type() === 'error') errors.push(e.text());});
  page.on('requestfailed', r => failedRequests.push(`${r.url()}: ${r.failure()?.errorText}`));
  for (const path of ['/', '/assets/styles.css', '/api/demo-data', '/assets/app.js', '/brand/el-gallo-giro-logo.png']) {
    const response = await context.request.get(new URL(path, url).href);
    assert.equal(response.status(), 200, path);
    if(path.endsWith('.js')) assert.match(response.headers()['content-type'], /javascript/);
  }
  checkpoints('index and all assets, including the Gallo Giro logo, return 200 with correct JavaScript MIME');
  await page.goto(url);
  const logo = page.getByRole('img', {name:'El Gallo Giro',exact:true});
  await expect(logo).toBeVisible();
  assert.deepEqual(await logo.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[406,251]);
  await expect(page.locator('#tbody [data-id]')).toHaveCount(8);
  await expect(page.locator('#kpis .kpi strong')).toHaveText(['$12,587.50','631','21','8']);
  await expect(page.locator('#bars .barrow b')).toHaveText(['$4,870.00','$4,654.00','$3,063.50']);
  await expect(page.locator('#ncrstate')).toHaveText('Receiving');
  checkpoints('overview: four KPIs, restaurant totals and simulated NCR status');
  await page.screenshot({path:`/tmp/gallo-giro-${label}-desktop.png`,fullPage:true});

  for(const period of ['current','previous']) {
    await page.locator('#period').selectOption(period);
    await page.locator('[data-page="overview"]').click();
    await expect(page.locator('#kpis .kpi strong')).toHaveText(period === 'current' ? ['$12,587.50','631','21','8'] : ['$11,991.50','603','16','8']);
    await page.locator('[data-page="employees"]').click();
    for (const [id,name,site,reg,ot,rate,pay,flag] of expected[period]) {
      await page.locator(`[data-id="${id}"]`).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.locator('#drawerbody h1')).toHaveText(name);
      await expect(page.locator('#drawerbody .details b')).toHaveText([String(reg), String(ot),money(rate),money(pay)]);
      await expect(page.locator('#drawerbody > .sub').nth(1)).toContainText(id === 'E-106' ? 'Former employee' : 'Active');
      await expect(page.locator('#drawerbody .health').nth(1)).toContainText('Nov 23 – Dec 6, 2026');
      await expect(page.locator('#drawerbody .health').nth(1)).toContainText('Nov 9 – Nov 22, 2026');
      if(id === 'E-101') await expect(page.locator('#drawerbody .health').nth(1).locator('b')).toHaveText(['$1,925.00','$1,848.00']);
      if(flag) await expect(page.locator('#drawerbody')).toContainText('possible missing clock-out');
      if(id === 'E-106') await page.keyboard.press('Escape'); else await page.locator('#close').click();
      await expect(page.getByRole('dialog')).not.toBeVisible();
    }
    checkpoints(`${period}: all eight employee profiles, hours/rates/amounts, history, status, Close and Escape`);

    for(const view of ['employees','timekeeping','exceptions']) {
      await page.locator(`[data-page="${view}"]`).click();
      for(const site of ['All','Site 01','Site 02','Site 03']) {
        await page.locator('#location').selectOption(site);
        const selected = expected[period].filter(r => (site==='All'||r[2]===site)&&(view!=='exceptions'||r[7]));
        await expect(page.locator('#tbody [data-id]')).toHaveCount(selected.length);
        const names = await page.locator('#tbody .empname').allTextContents();
        assert.deepEqual(names, selected.map(r=>r[1]));
        for(const r of selected) {
          const row = page.locator('#tbody tr').filter({has:page.locator(`[data-id="${r[0]}"]`)});
          await expect(row.locator('td').nth(4)).toHaveText(view === 'timekeeping' ? String(r[3]+r[4]) : money(r[6]));
        }
      }
      await page.locator('#location').selectOption('All');
      await page.locator('#search').fill(view === 'exceptions' ? 'Andres' : 'maria');
      await expect(page.locator('#tbody [data-id]')).toHaveCount(1);
      await page.locator('#search').fill('E-106');
      await expect(page.locator('#tbody [data-id]')).toHaveCount(1);
      await page.locator('#search').fill('does-not-exist');
      await expect(page.locator('#tbody')).toHaveText('No matching employee records.');
      await page.locator('#search').fill('');
      checkpoints(`${period}/${view}: four restaurant filters, displayed values, name/ID search and no results`);
    }
  }

  async function exportCheck(expectedRows) {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'gallo-giro-payroll-DEMO.csv');
    const text = await fs.readFile(await download.path(),'utf8');
    const lines = text.split('\r\n');
    assert.equal(lines.length,expectedRows.length+1,'CSV row count and CRLF line endings');
    assert.equal(lines[0],'Employee ID,Employee,Restaurant,Job,Regular hours,Overtime hours,Reported payroll cost USD,Review');
    for(let i=0;i<expectedRows.length;i++) {
      const r=expectedRows[i];
      const cells=lines[i+1].slice(1,-1).split('","');
      assert.equal(cells.length,8);
      assert.deepEqual([cells[0],cells[1],cells[2],cells[4],cells[5],cells[6],cells[7]], [r[0],r[1],r[2],String(r[3]),String(r[4]),r[6].toFixed(2),r[7]?'Review':'No flag']);
    }
  }
  await page.locator('[data-page="employees"]').click();
  await page.locator('#location').selectOption('Site 01');
  await page.locator('#search').fill('E-101');
  await exportCheck([expected.previous[0]]);
  await page.locator('#search').fill('does-not-exist');
  await exportCheck([]);
  await page.locator('#search').fill('');
  await page.locator('#location').selectOption('All');
  await page.locator('#period').selectOption('current');
  await page.locator('[data-page="exceptions"]').click();
  await exportCheck(expected.current.filter(r=>r[7]));
  checkpoints('CSV: selected period + restaurant + ID, empty export, review-only export, quoted columns and CRLF');

  await page.locator('[data-page="sync"]').click();
  await expect(page.locator('#export')).not.toBeVisible();
  await page.locator('#retry').click();
  await expect(page.locator('#syncresult')).toHaveText('Final demo delivery archived · 8 sample employees. No live connection.');
  await page.locator('#disconnect').click();
  await expect(page.locator('#ncrstate')).toHaveText('Disconnected');
  await page.locator('#retry').click();
  await expect(page.locator('#syncresult')).toContainText('Archived records remain available');
  await page.locator('[data-page="employees"]').click();
  await expect(page.locator('#tbody [data-id]')).toHaveCount(8);
  await page.locator('[data-id="E-106"]').click();
  await expect(page.locator('#drawerbody')).toContainText('NCR connection simulated as disconnected.');
  await expect(page.locator('#drawerbody .health').nth(1).locator('b')).toHaveText(['$1,120.00','$1,050.00']);
  await page.keyboard.press('Escape');
  await page.locator('[data-page="sync"]').click();
  await page.locator('#disconnect').click();
  await expect(page.locator('#ncrstate')).toHaveText('Receiving');
  checkpoints('archive: final delivery, disconnect, retry, retained former employee history, reconnect');

  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:1000});
    await expect(logo).toBeVisible();
    const logoBounds = await logo.boundingBox();
    assert.ok(Math.abs(logoBounds.width/logoBounds.height - 406/251)<0.01,'original logo aspect ratio');
    assert.ok(logoBounds.x>=0 && logoBounds.x+logoBounds.width<=width,'logo fits viewport');
    for(const view of ['overview','employees','timekeeping','exceptions','sync']) {
      await page.locator(`[data-page="${view}"]`).click();
      const dimensions = await page.evaluate(() => ({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      assert.ok(dimensions.scroll<=dimensions.viewport,`${view} at ${width}px: horizontal page overflow ${JSON.stringify(dimensions)}`);
      if(width===390) await page.screenshot({path:`/tmp/gallo-giro-${label}-mobile-${view}.png`,fullPage:true});
    }
    await page.locator('[data-page="employees"]').click();
    await page.locator('[data-id="E-101"]').click();
    await expect(page.locator('#drawerbody')).toBeVisible();
    const rect = await page.locator('#drawerbody').boundingBox();
    assert.ok(rect.x>=0 && rect.x+rect.width<=width);
    await page.keyboard.press('Escape');
    checkpoints(`${width}px: five navigation views, no horizontal page overflow, employee drawer fits`);
  }
  await page.reload();
  await expect(page.locator('#ncrstate')).toHaveText('Receiving');
  assert.deepEqual(errors,[],'no JavaScript/console errors');
  assert.deepEqual(failedRequests,[],'no failed network requests');
  checkpoints('clean browser reload, no JavaScript errors or failed requests');
  await fs.writeFile(`/tmp/gallo-giro-${label}-results.json`,JSON.stringify({url,browser:'Firefox',cases,errors,failedRequests},null,2));
  console.log(`VERIFIED ${cases.length} scenario groups at ${url}`);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();});
