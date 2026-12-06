const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../dist');
const origin = 'http://fakedex.test';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}),
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    let records = [];
    let unavailable = false;
    let detailUnavailable = false;
    let rejectWrites = false;
    let authenticated = false;
    let csrfToken = 'csrf-before-login';
    const writes = [];
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      requests.push(url.pathname + url.search);
      if (url.pathname.startsWith('/api/')) {
        if (unavailable || (detailUnavailable && url.pathname !== '/api/pokemons')) {
          return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
        }
        const method = route.request().method();
        if (url.pathname === '/api/auth/csrf') return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: csrfToken } });
        if (url.pathname === '/api/auth/session') return route.fulfill({ status: authenticated ? 200 : 401, json: authenticated ? { username: 'admin' } : {} });
        if (method !== 'GET') assert.equal(route.request().headers()['x-csrf-token'], csrfToken);
        if (url.pathname === '/api/auth/login') {
          const data = new URLSearchParams(route.request().postData());
          if (data.get('username') !== 'admin' || data.get('password') !== 'correct-password') return route.fulfill({ status: 401, json: {} });
          authenticated = true; csrfToken = 'csrf-after-login';
          return route.fulfill({ status: 204 });
        }
        if (url.pathname === '/api/auth/logout') {
          authenticated = false; csrfToken = 'csrf-after-logout';
          return route.fulfill({ status: 204 });
        }
        if (method !== 'GET') {
          if (!authenticated) return route.fulfill({ status: 401, json: {} });
          writes.push({ method, path: url.pathname, body: route.request().postDataJSON() });
          if (rejectWrites) return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
          const number = Number(url.pathname.split('/').pop());
          if (method === 'DELETE') {
            if (records.some(p => p.number !== number && p.evolutions.includes(number))) return route.fulfill({ status: 409, json: {} });
            records = records.filter(p => p.number !== number);
            return route.fulfill({ status: 204 });
          }
          const body = route.request().postDataJSON();
          if (method === 'POST' && records.some(p => p.number === body.number)) return route.fulfill({ status: 409, json: {} });
          if (method === 'POST') records.push(body);
          if (method === 'PUT') records = records.map(p => p.number === number ? body : p);
          return route.fulfill({ status: method === 'POST' ? 201 : 200, json: body });
        }
        if (url.pathname === '/api/pokemons') {
          const index = Number(url.searchParams.get('page') || 0);
          const size = Number(url.searchParams.get('size') || 20);
          return route.fulfill({ json: { items: records.slice(index * size, (index + 1) * size), total: records.length, page: index, size } });
        }
        const record = records.find(p => p.number === Number(url.pathname.split('/').pop()));
        return route.fulfill({ status: record ? 200 : 404, json: record || { detail: 'Not found' } });
      }
      const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) return route.fulfill({ status: 404 });
      try {
        return route.fulfill({ body: await fs.readFile(file), contentType: mime[path.extname(file)] || 'application/octet-stream' });
      } catch { return route.fulfill({ status: 404 }); }
    });
    async function waitText(selector, text) {
      await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.textContent.includes(text), { selector, text });
    }
    for (const file of ['index.html', 'fakedex.html']) {
      await page.goto(`${origin}/${file}`);
      await waitText('[data-testid="status-message"]', 'No species registered');
      assert.equal(await page.locator('[data-testid="catalog-count"]').textContent(), '0 species');
      assert.equal(await page.locator('[data-testid="pkmn-card"]').count(), 0);
      if (file === 'index.html') assert.equal(await page.locator('main').isVisible(), false);
      unavailable = true;
      await page.reload();
      await waitText('[data-testid="status-message"]', 'Unable to load');
      unavailable = false;
      await page.locator('[data-testid="retry-btn"]').click();
      await waitText('[data-testid="status-message"]', 'No species registered');
    }
    records = Array.from({ length: 102 }, (_, i) => ({
      number: 2 + i * 6, name: i === 0 ? 'SPECIMEN' : i === 1 ? 'SECOND' : `SPECIES ${i}`,
      description: i === 0 ? '<b>Safe description</b>' : null,
      category: 'Example', ability: 'Overgrow', heightMeters: i === 0 ? 0.6 : null, weightKg: null,
      image: 'images/pkmn-img/001.png', shinyImage: i === 0 ? 'images/pkmn-img-shiny/001_s.png' : null,
      alternateImage: i === 0 ? 'images/pkmn-img/002.png' : null, alternateShinyImage: null,
      types: ['GRASS'], evolutions: i === 0 ? [2, 8] : [],
    }));
    records[2].name = '<img src=x onerror=alert(1)>';
    await page.goto(`${origin}/fakedex.html`);
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="pkmn-card"]').length === 102);
    assert.ok(requests.includes('/api/pokemons?page=1&size=100'));
    assert.equal(await page.locator('[data-testid="pkmn-card"] img').count(), 102);
    await page.locator('[data-testid="pkmn-card"]').first().click();
    await waitText('[data-testid="pkmn-name"]', 'SPECIMEN');
    assert.ok(page.url().endsWith('index.html?number=2'));
    assert.equal(await page.locator('[data-testid="pkmn-text"]').textContent(), '<b>Safe description</b>');
    assert.equal(await page.locator('[data-testid="pkmn-text"] b').count(), 0);
    assert.equal(await page.locator('[data-testid="pkmn-height"]').textContent(), '0.6 m');
    assert.equal(await page.locator('[data-testid="pkmn-weight"]').textContent(), 'Unknown');
    assert.equal(await page.locator('[data-testid="evolution-link"]').count(), 2);
    await page.locator('[data-testid="btn-shiny"]').click();
    assert.match(await page.locator('[data-testid="pkmn-img"]').getAttribute('src'), /001_s.png$/);
    await page.locator('[data-testid="btn-form"]').click();
    assert.equal(await page.locator('[data-testid="btn-shiny"]').isDisabled(), true);
    assert.equal(await page.locator('[data-testid="btn-shiny"]').getAttribute('aria-pressed'), 'false');
    await page.locator('[data-testid="next-btn"]').click();
    await waitText('[data-testid="pkmn-name"]', 'SECOND');
    assert.ok(page.url().endsWith('number=8'));
    assert.equal(await page.locator('[data-testid="evolution__section"]').isVisible(), false);
    assert.equal(await page.locator('[data-testid="btn-form"]').isVisible(), false);
    await page.goBack();
    await waitText('[data-testid="pkmn-name"]', 'SPECIMEN');
    await page.locator('[data-testid="prev-btn"]').click();
    await waitText('[data-testid="pkmn-name"]', 'SPECIES 101');
    await page.keyboard.press('ArrowRight');
    await waitText('[data-testid="pkmn-name"]', 'SPECIMEN');
    await page.locator('[data-testid="search-toggle"]').click();
    await page.locator('#search-input').fill(' second ');
    await page.locator('#search-input').press('Enter');
    await waitText('[data-testid="pkmn-name"]', 'SECOND');
    await page.locator('[data-testid="search-toggle"]').click();
    await page.locator('#search-input').fill('3');
    await page.locator('#search-input').press('Enter');
    await waitText('[data-testid="error-msg"]', 'No species found');
    await page.locator('#search-input').fill('14');
    await page.locator('#search-input').press('Enter');
    await waitText('[data-testid="pkmn-name"]', '<img src=x');
    assert.equal(await page.locator('[data-testid="pkmn-name"] img').count(), 0);
    await page.goto(`${origin}/index.html?number=999`);
    await waitText('[data-testid="status-message"]', 'Species not found');
    assert.equal(await page.locator('main').isVisible(), false);
    detailUnavailable = true;
    await page.goto(`${origin}/index.html?number=2`);
    await waitText('[data-testid="status-message"]', 'Unable to load this species');
    detailUnavailable = false;
    await page.locator('[data-testid="retry-btn"]').click();
    await waitText('[data-testid="pkmn-name"]', 'SPECIMEN');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    records = [];
    await page.goto(`${origin}/manage.html`);
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
    assert.equal(await page.locator('#species-form').count(), 0);
    await page.locator('[name=username]').fill('admin');
    await page.locator('[name=password]').fill('wrong-password');
    await page.locator('#sign-in').click();
    await page.getByRole('alert').filter({ hasText: 'Invalid username or password' }).waitFor();
    assert.equal(await page.locator('[name=password]').inputValue(), '');
    await page.locator('[name=password]').fill('correct-password');
    await page.locator('#sign-in').click();
    await waitText('[data-testid="status-message"]', 'No species registered');
    const field = name => page.locator(`[name="${name}"]`);
    const row = number => page.locator(`[data-testid="manage-species"][data-number="${number}"]`);
    await page.locator('#save-species').click();
    assert.equal(writes.length, 0);
    await field('number').fill('1');
    await field('name').fill('<b>New species</b>');
    await field('category').fill('Test');
    await field('ability').fill('Test ability');
    await field('image').fill('images/pkmn-img/001.png');
    await page.locator('[name=types][value=GRASS]').check();
    await page.locator('[name=types][value=DARK]').check();
    await page.locator('[name=types][value=WATER]').check();
    await page.locator('#save-species').click();
    assert.equal(writes.length, 0);
    await page.locator('[name=types][value=WATER]').uncheck();
    await field('evolutions').fill('1, 01');
    await page.locator('#save-species').click();
    assert.equal(writes.length, 0);
    await field('evolutions').fill('1');
    await page.locator('#save-species').click();
    await waitText('#operation-status', 'Species created');
    await row(1).waitFor();
    assert.equal(writes[0].method, 'POST');
    assert.equal(writes[0].body.heightMeters, null);
    assert.deepEqual(writes[0].body.evolutions, [1]);
    assert.equal(await row(1).locator('strong b').count(), 0);
    assert.equal(await field('number').getAttribute('readonly'), '');
    await page.locator('#new-species').click();
    await row(1).locator('[data-testid="edit-species"]').click();
    await waitText('#editor-title', 'Edit species 001');
    assert.equal(await field('name').inputValue(), '<b>New species</b>');
    assert.equal(await page.locator('[name=types][value=DARK]').isChecked(), true);
    await field('name').fill('Updated species');
    rejectWrites = true;
    await page.locator('#save-species').click();
    await waitText('#operation-error', 'Could not confirm');
    assert.equal(await field('name').inputValue(), 'Updated species');
    rejectWrites = false;
    authenticated = false;
    await page.locator('#save-species').click();
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
    assert.equal(await page.locator('#species-form').isVisible(), false);
    await page.locator('[name=username]').fill('admin');
    await page.locator('[name=password]').fill('correct-password');
    await page.locator('#sign-in').click();
    await page.locator('#species-form').waitFor();
    assert.equal(await field('name').inputValue(), 'Updated species');
    await page.locator('#save-species').click();
    await waitText('#operation-status', 'Species updated');
    assert.equal(writes.at(-1).method, 'PUT');
    await waitText('[data-testid="manage-species"] strong', 'Updated species');
    await page.locator('#new-species').click();
    await field('number').fill('1');
    await field('name').fill('Duplicate');
    await field('category').fill('Test');
    await field('ability').fill('Test');
    await field('image').fill('images/pkmn-img/001.png');
    await page.locator('[name=types][value=GRASS]').check();
    await page.locator('#save-species').click();
    await waitText('#operation-error', 'number is already registered');
    assert.equal(await field('name').inputValue(), 'Duplicate');
    await field('number').fill('2');
    await field('name').fill('Second');
    await field('evolutions').fill('1,2');
    await page.locator('#save-species').click();
    await waitText('#operation-status', 'Species created');
    await row(2).waitFor();
    const deleteCount = () => writes.filter(w => w.method === 'DELETE').length;
    const previous = deleteCount();
    page.once('dialog', dialog => dialog.dismiss());
    await row(1).locator('[data-testid="delete-species"]').click();
    assert.equal(deleteCount(), previous);
    page.once('dialog', dialog => dialog.accept());
    await row(1).locator('[data-testid="delete-species"]').click();
    await waitText('#operation-error', 'another evolution chain');
    assert.equal(await row(1).count(), 1);
    await row(2).locator('[data-testid="edit-species"]').click();
    await waitText('#editor-title', 'Edit species 002');
    await field('evolutions').fill('');
    await page.locator('#save-species').click();
    await waitText('#operation-status', 'Species updated');
    page.once('dialog', dialog => dialog.accept());
    await row(1).locator('[data-testid="delete-species"]').click();
    await waitText('#operation-status', 'Species deleted');
    await row(1).waitFor({ state: 'detached' });
    assert.equal(await field('number').inputValue(), '2');
    await field('name').fill('Unsaved');
    await page.locator('#refresh-list').click();
    await row(2).waitFor();
    assert.equal(await field('name').inputValue(), 'Unsaved');
    page.once('dialog', dialog => dialog.dismiss());
    await page.locator('#cancel-edit').click();
    assert.equal(await field('name').inputValue(), 'Unsaved');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#cancel-edit').click();
    assert.equal(await field('number').inputValue(), '');
    await page.locator('#species-filter').fill('nothing matches');
    await waitText('[data-testid="status-message"]', 'No species match');
    await page.locator('#species-filter').fill('Second');
    assert.equal(await row(2).count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    unavailable = true;
    await page.reload();
    await waitText('[data-testid="status-message"]', 'Unable to check your session');
    unavailable = false;
    await page.locator('[data-testid="retry-btn"]').click();
    await row(2).waitFor();
    page.once('dialog', dialog => dialog.accept());
    await row(2).locator('[data-testid="delete-species"]').click();
    await waitText('#operation-status', 'Species deleted');
    await waitText('[data-testid="status-message"]', 'No species registered');
    assert.equal(records.length, 0);
    await page.locator('#sign-out').click();
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
    assert.equal(authenticated, false);
    assert.equal(await page.locator('#species-form').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    await page.goto(`${origin}/fakedex.html`);
    await waitText('[data-testid="status-message"]', 'No species registered');
    await page.goto(`${origin}/manage.html`);
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
    assert.equal(requests.some(url => /data\.js|pokemons\.json/.test(url)), false);
    assert.deepEqual(errors, []);
    console.log('Frontend: empty/error/retry, pagination, links, sparse navigation, history, search, variants, missing details, safe text, mobile and management CRUD, login, CSRF, session expiry and logout checks passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
