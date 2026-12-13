const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  let server;
  let browser;
  let base = process.env.BASE_URL;
  if (!base) {
    const root = path.resolve(__dirname, '../dist');
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
    server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (!url.pathname.startsWith('/fakedex/')) { res.writeHead(404).end(); return; }
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname.slice('/fakedex'.length)), url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      fs.createReadStream(file).pipe(res);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}/fakedex/`;
  }
  try {
    browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined, headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const imageReady = async () => {
      await page.locator('.pokemon-artwork image').evaluate(async (element) => { const image = new Image(); image.src = element.getAttribute('href'); await image.decode(); });
    };
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'horizontal overflow');
    await page.goto(base);
    await page.getByRole('heading', { name: 'Coattinny', exact: true }).waitFor();
    await imageReady();
    await page.screenshot({ path: '/tmp/fakedex-desktop.png', fullPage: true, animations: 'disabled' });
    assert.equal(await page.locator('.summary-table dt').allTextContents().then((items) => items.join(',')), 'Name,Type,Category,Abilities,Height,Weight');
    await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
    await imageReady();
    assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith('001_s.png'));
    await page.getByRole('button', { name: 'Previous Pokémon', exact: true }).click();
    await page.getByRole('heading', { name: 'Wysflame', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Original appearance', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Next Pokémon', exact: true }).click();
    await page.getByRole('heading', { name: 'Coattinny', exact: true }).waitFor();
    await page.getByRole('button', { name: 'View Coatthief', exact: true }).click();
    await page.getByRole('heading', { name: 'Coatthief', exact: true }).waitFor();
    await page.locator('body').click({ position: { x: 10, y: 300 } });
    await page.keyboard.press('ArrowDown');
    await page.getByRole('heading', { name: 'Saquacyn', exact: true }).waitFor();
    await page.goto(base + '#pokemon/162');
    await page.getByRole('button', { name: 'Eternal Form shiny appearance', exact: true }).click();
    await imageReady();
    assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith('162_es.png'));
    assert.equal(await page.locator('.artwork-caption').innerText(), 'Eternal Form · Shiny');
    assert.equal(await page.locator('.variant-button').count(), 4);
    await noOverflow();
    await page.screenshot({ path: '/tmp/fakedex-desktop-variants.png', fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: 'Eternal Form appearance', exact: true }).click();
    await imageReady();
    assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith('162_e.png'));
    await page.goto(base + '#pokemon/163');
    await page.getByRole('button', { name: 'Eternal Form appearance', exact: true }).click();
    await imageReady();
    assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith('163_e.png'));
    await page.getByRole('heading', { name: 'Stray Cat', exact: true }).waitFor();
    assert.deepEqual(await page.locator('.summary-table dd').nth(1).locator('img').evaluateAll((images) => images.map((image) => image.alt)), ['psychic', 'dark']);
    await page.goto(base + '#pokemon/026');
    await page.getByRole('region', { name: 'Pokédex description', exact: true }).waitFor();
    assert.match(await page.locator('.dex-entry p').textContent(), /^Ainda não é o melhor em voar/);
    await page.screenshot({ path: '/tmp/fakedex-pdf-description-desktop.png', fullPage: true, animations: 'disabled' });
    await page.goto(base + '#pokemon/039');
    await page.getByRole('heading', { name: 'Goomy', exact: true }).waitFor();
    assert.ok(await page.getByText('Not specified', { exact: true }).count() >= 4);
    await page.getByRole('searchbox').fill('coatt');
    await page.getByRole('heading', { name: /Every species/ }).waitFor();
    assert.equal(await page.locator('.catalog-card').count(), 2);
    await page.getByRole('searchbox').fill('not-a-pokemon');
    await page.getByRole('heading', { name: 'No Pokémon found' }).waitFor();
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    assert.equal(await page.locator('.catalog-card').count(), 166);
    await page.getByRole('combobox').selectOption('fire');
    const count = await page.locator('.catalog-card').count();
    assert.ok(count > 0 && count < 166);
    await page.goto(base + 'fakedex.html');
    await page.locator('.catalog-card').first().waitFor();
    await page.goto(base + '#pokemon/162');
    for (const width of [760, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await imageReady();
      await noOverflow();
      for (const name of ['Previous Pokémon', 'Next Pokémon', 'Eternal Form shiny appearance']) {
        const box = await page.getByRole('button', { name, exact: true }).boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= width, `${name} outside viewport at ${width}px`);
      }
      if (width === 390) await page.screenshot({ path: '/tmp/fakedex-mobile.png', fullPage: true, animations: 'disabled' });
    }
    await page.setViewportSize({ width: 320, height: 844 });
    for (const num of ['035', '099', '108']) {
      await page.goto(base + '#pokemon/' + num);
      await imageReady();
      await noOverflow();
      if (num === '099') await page.screenshot({ path: '/tmp/fakedex-pdf-longname-mobile.png', fullPage: true, animations: 'disabled' });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Open search', exact: true }).click();
    await page.getByRole('searchbox').fill('166');
    assert.equal(await page.locator('.catalog-card').count(), 1);
    await page.locator('.catalog-card').click();
    await page.getByRole('heading', { name: 'Wysflame', exact: true }).waitFor();
    await imageReady();
    await noOverflow();
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(base + '#pokemon/001');
    const evolution = page.getByRole('region', { name: 'Evolution chain', exact: true });
    await evolution.getByText('Level 14', { exact: true }).waitFor();
    await evolution.getByText('Level 32', { exact: true }).waitFor();
    assert.equal(await evolution.locator('.evolution-connector').count(), 2);
    assert.deepEqual(await evolution.locator('.evolution-types img').evaluateAll((images) => images.map((image) => image.alt)), ['grass', 'grass', 'dark', 'grass', 'dark']);
    await evolution.screenshot({ path: '/tmp/fakedex-evolution-desktop.png' });
    await page.goto(base + '#pokemon/028');
    assert.equal(await evolution.locator('.evolution-list').count(), 2);
    await evolution.getByText('Holding Razor Claw', { exact: true }).waitFor();
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      for (const num of ['001', '076', '117', '162']) {
        await page.goto(base + '#pokemon/' + num);
        await page.getByRole('region', { name: 'Evolution chain', exact: true }).waitFor();
        await noOverflow();
      }
    }
    assert.deepEqual(await evolution.locator('.evolution-arrows span').allTextContents(), ['→', '←']);
    await evolution.getByRole('button', { name: 'View Stray Dog', exact: true }).nth(1).click();
    await page.getByRole('heading', { name: 'Stray Dog', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Eternal Form appearance', exact: true }).getAttribute('aria-pressed'), 'true');
    await evolution.getByRole('button', { name: 'View Stray Dog', exact: true }).nth(0).click();
    await page.getByRole('heading', { name: 'Stray Dog', exact: true }).waitFor();
    assert.equal(await page.locator('.artwork-caption').innerText(), 'Mortal Form');
    await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
    assert.equal(await page.locator('.artwork-caption').innerText(), 'Mortal Form · Shiny');
    await page.getByRole('button', { name: 'Original appearance', exact: true }).click();
    await evolution.screenshot({ path: '/tmp/fakedex-evolution-forms-mobile.png' });
    await page.goto(base + '#pokemon/083');
    await page.getByRole('heading', { name: 'Rubbiurill', exact: true }).waitFor();
    assert.deepEqual(await page.locator('.summary-table dd').nth(1).locator('img').evaluateAll((images) => images.map((image) => image.alt)), ['fighting', 'fairy']);
    assert.equal(await page.locator('.summary-table dd').nth(3).innerText(), 'Iron Fist (1) / Huge Power (2) / Sap Sipper (H)');
    for (const [num, name, method] of [['099', 'Larbabee', 'Honey'], ['125', 'Hogghonk', 'Peat Block']]) {
      await page.goto(base + '#pokemon/' + num);
      await page.getByRole('heading', { name, exact: true }).waitFor();
      await evolution.getByText(method, { exact: true }).waitFor();
      await noOverflow();
    }
    await page.goto(base + '#pokemon/162');
    await page.getByRole('button', { name: 'Eternal Form appearance', exact: true }).click();
    assert.equal(await page.locator('.summary-table dd').nth(2).innerText(), 'Holy Beast Pokémon');
    for (const num of ['025', '029', '065', '093', '100', '145', '149', '152', '165']) {
      await page.goto(base + '#pokemon/' + num);
      await imageReady();
      await noOverflow();
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      for (const [num, viewBox] of [['093', '707 401 820 743'], ['094', '173 318 1351 726']]) {
        await page.goto(base + '#pokemon/' + num);
        await imageReady();
        assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith(`${num}.png`));
        assert.equal(await page.locator('.pokemon-artwork').getAttribute('viewBox'), viewBox);
        await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
        await imageReady();
        assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith(`${num}_s.png`));
        assert.equal(await page.locator('.pokemon-artwork').getAttribute('viewBox'), viewBox);
        await noOverflow();
        await page.locator('.artwork-stage').screenshot({ path: `/tmp/fakedex-${num}-shiny-${width}.png` });
      }
    }
    for (const num of ['120', '141', '142', '143', '144', '145']) {
      await page.goto(base + '#pokemon/' + num);
      await imageReady();
      assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith(`${num}.png`));
      assert.equal((await page.locator('.pokemon-artwork').getAttribute('viewBox')).split(' ').length, 4);
      await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
      await imageReady();
      assert.ok((await page.locator('.pokemon-artwork image').getAttribute('href')).endsWith(`${num}_s.png`));
      await noOverflow();
      if (['120', '141', '145'].includes(num)) await page.locator('.artwork-stage').screenshot({ path: `/tmp/fakedex-corrected-${num}.png`, animations: 'disabled' });
    }
    assert.deepEqual(errors, []);
    console.log('Passed: production subdirectory, desktop/mobile (320/390/760/1440px), navigation, wraparound, keyboard, evolutions, forms, variants, search, filters, legacy catalog URL, images and console.');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
