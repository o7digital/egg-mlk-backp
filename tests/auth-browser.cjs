const { firefox, expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const url = process.env.DEMO_URL || 'http://localhost:4173';
const usersPath = path.join(process.cwd(),'.local/browser-users.json');
let browser;
(async()=>{
  const users=JSON.parse(await fs.readFile(usersPath,'utf8'));
  browser=await firefox.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url); await expect(page).toHaveURL(/login.html$/); await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
  const logo=page.getByRole('img',{name:'El Gallo Giro'}); await expect(logo).toBeVisible();
  for(const width of [1440,390]) { await page.setViewportSize({width,height:1000}); assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)); await page.screenshot({path:'/tmp/gallo-giro-auth-login-'+width+'.png',fullPage:true}); }
  console.log('PASS anonymous redirect and responsive login screen');
  const noScript=await browser.newContext({javaScriptEnabled:false});
  const noScriptPage=await noScript.newPage(); await noScriptPage.goto(url);
  await expect(noScriptPage.locator('#auth-submit')).toBeDisabled();
  assert.equal(await noScriptPage.locator('#auth-form').getAttribute('method'),'post');
  assert.equal(await noScriptPage.locator('#auth-form').getAttribute('action'),'/api/auth/sign-in/email');
  await noScript.close(); console.log('PASS sign-in fails closed without JavaScript and never defaults to GET');

  const credentials=await fs.readFile(path.join(os.homedir(),'Downloads/Gallo_Giro_Demo_Acces_Temporaires.txt'),'utf8');
  const accounts=[...credentials.matchAll(/Email: ([^\n]+)\nRole: ([^\n]+)\nTemporary password: ([^\n]+)/g)];
  assert.equal(accounts.length,3,'the requested three accounts have credentials');
  for(const [,email,role,password] of accounts) {
    await page.locator('#email').fill(email); await page.locator('#password').fill(password); await page.locator('#auth-submit').click();
    await expect(page).toHaveURL(/change-password.html$/); await expect(page.locator('#account-email')).toHaveText(email);
    const response=await page.request.get(new URL('/api/session',url).href); const session=await response.json(); assert.equal(session.user.role,role); assert.equal(session.user.mustChangePassword,true);
    await page.locator('#auth-signout').click(); await expect(page).toHaveURL(/login.html$/);
  }
  console.log('PASS all three requested accounts sign in with the correct role and require a password change');

  const viewer=users.find(user=>user.role==='viewer');
  await page.locator('#email').fill(viewer.email); await page.locator('#password').fill(viewer.password); await page.locator('#auth-submit').click(); await expect(page).toHaveURL(/change-password.html$/);
  const newPassword=crypto.randomBytes(18).toString('base64url')+'!9a';
  await page.locator('#password').fill(viewer.password); await page.locator('#new-password').fill(newPassword); await page.locator('#confirm-password').fill(newPassword+'x'); await page.locator('#auth-submit').click(); await expect(page.locator('#auth-error')).toHaveText('The new passwords do not match.');
  await page.locator('#confirm-password').fill(newPassword); await page.locator('#auth-submit').click(); await expect(page.locator('#tbody [data-id]')).toHaveCount(8);
  await expect(page.locator('#system-nav')).not.toBeVisible(); assert.equal((await page.request.get(new URL('/api/admin/users',url).href)).status(),403);
  await page.locator('#logout').click(); await expect(page).toHaveURL(/login.html$/);
  await page.goBack(); await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
  console.log('PASS forced password change, viewer restrictions, logout and browser Back');

  const admin=users.find(user=>user.role==='super_admin');
  await page.locator('#email').fill(admin.email); await page.locator('#password').fill(admin.password); await page.locator('#auth-submit').click(); await expect(page.locator('#tbody [data-id]')).toHaveCount(8);
  const cookies=await context.cookies(); const sessionCookie=cookies.find(cookie=>cookie.name.includes('session_token')); assert.ok(sessionCookie?.httpOnly); assert.equal(sessionCookie.sameSite,'Lax'); if(url.startsWith('https:')) assert.equal(sessionCookie.secure,true);
  await page.locator('#system-nav').click(); await expect(page.getByRole('heading',{name:'Windows Server & SQL Server'})).toBeVisible(); await expect(page.locator('.setup-fields input').first()).toBeDisabled();
  await expect(page.locator('#demo-users .user-row')).toHaveCount(5);
  const row=page.locator('.user-row').filter({hasText:viewer.email});
  page.once('dialog',dialog=>dialog.accept()); await row.getByRole('button',{name:'Reset temporary password'}).click(); await expect(page.locator('#reset-result')).toBeVisible(); await expect(page.locator('#reset-email')).toHaveText(viewer.email); assert.ok((await page.locator('#reset-password').textContent()).length>=24);
  await page.locator('#dismiss-password').click(); await expect(page.locator('#reset-result')).not.toBeVisible(); await expect(page.locator('#reset-password')).toHaveText('');
  await expect(row).toContainText('Password change required');
  for(const width of [1440,390]) { await page.setViewportSize({width,height:1000}); assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)); await page.screenshot({path:'/tmp/gallo-giro-auth-system-'+width+'.png',fullPage:true}); }
  await context.storageState({path:'.local/browser-storage.json'}); await fs.chmod('.local/browser-storage.json',0o600);
  assert.deepEqual(errors,[]);
  console.log('PASS super administrator setup screen, account list, password reset, cookie flags and mobile layout');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();});
