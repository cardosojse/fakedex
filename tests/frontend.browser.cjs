const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const catalog = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../pokemons.json'), 'utf8'));
const byNum = (num) => {
  const pokemon = catalog.find((entry) => entry.num === num);
  assert.ok(pokemon, `Missing UI test species ${num}`);
  return pokemon;
};
const displayName = (name) => name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[ -])\w/g, (letter) => letter.toUpperCase()) : name;
const nameOf = (num) => displayName(byNum(num).name);
const typesOf = (entry) => entry.pokemonTypes.map((type) => path.basename(type, '.png'));
const firstForm = (num) => byNum(num).forms[0];
const formVariantId = (form) => form.id === 'alternate' ? 'alternate' : `form-${form.id}`;
const formImage = (num, form, shiny = false) => form[shiny ? 'shiny' : 'img'] ?? byNum(num)[shiny ? 'altFormShiny' : 'altForm'];
const evolutionPaths = (num) => {
  const stages = byNum(num).evolution;
  return stages.filter((stage) => !stages.some((child) => child.evolvesFrom === stage.num)).map((leaf) => {
    const result = [leaf];
    let parent = stages.find((stage) => stage.num === leaf.evolvesFrom);
    while (parent && !result.includes(parent)) {
      result.unshift(parent);
      parent = stages.find((stage) => stage.num === parent.evolvesFrom);
    }
    return result;
  });
};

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
      await page.locator('.pokemon-artwork').evaluate(async (element) => { const image = new Image(); image.src = element.tagName.toLowerCase() === 'svg' ? element.querySelector('image').getAttribute('href') : element.getAttribute('src'); await image.decode(); });
    };
    const artworkPath = () => page.locator('.pokemon-artwork').evaluate((element) => element.tagName.toLowerCase() === 'svg' ? element.querySelector('image').getAttribute('href') : element.getAttribute('src'));
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'horizontal overflow');
    await page.goto(base);
    await page.getByRole('heading', { name: nameOf('001'), exact: true }).waitFor();
    await imageReady();
    await page.screenshot({ path: '/tmp/fakedex-desktop.png', fullPage: true, animations: 'disabled' });
    assert.equal(await page.locator('.summary-table dt').allTextContents().then((items) => items.join(',')), 'Name,Type,Category,Abilities,Height,Weight');
    await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
    await imageReady();
    assert.ok((await artworkPath()).endsWith(byNum('001').shiny));
    await page.getByRole('button', { name: 'Previous Pokémon', exact: true }).click();
    await page.getByRole('heading', { name: displayName(catalog.at(-1).name), exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Original appearance', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Next Pokémon', exact: true }).click();
    await page.getByRole('heading', { name: nameOf('001'), exact: true }).waitFor();
    await page.getByRole('button', { name: `View ${nameOf('002')}`, exact: true }).click();
    await page.getByRole('heading', { name: nameOf('002'), exact: true }).waitFor();
    await page.locator('body').click({ position: { x: 10, y: 300 } });
    await page.keyboard.press('ArrowDown');
    await page.getByRole('heading', { name: nameOf('003'), exact: true }).waitFor();
    await page.goto(base + '#pokemon/162');
    await page.getByRole('button', { name: `${firstForm('162').label} shiny appearance`, exact: true }).click();
    await imageReady();
    assert.ok((await artworkPath()).endsWith(formImage('162', firstForm('162'), true)));
    assert.equal(await page.locator('.artwork-caption').innerText(), `${firstForm('162').label} · Shiny`);
    assert.equal(await page.locator('.variant-button').count(), 4);
    await noOverflow();
    await page.screenshot({ path: '/tmp/fakedex-desktop-variants.png', fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: `${firstForm('162').label} appearance`, exact: true }).click();
    await imageReady();
    assert.ok((await artworkPath()).endsWith(formImage('162', firstForm('162'))));
    await page.goto(base + '#pokemon/163');
    await page.getByRole('button', { name: `${firstForm('163').label} appearance`, exact: true }).click();
    await imageReady();
    assert.ok((await artworkPath()).endsWith(formImage('163', firstForm('163'))));
    await page.getByRole('heading', { name: nameOf('163'), exact: true }).waitFor();
    assert.deepEqual(await page.locator('.summary-table dd').nth(1).locator('img').evaluateAll((images) => images.map((image) => image.alt)), typesOf(firstForm('163')));
    await page.goto(base + '#pokemon/026');
    await page.getByRole('region', { name: 'Pokédex description', exact: true }).waitFor();
    assert.equal(await page.locator('.dex-entry p').textContent(), byNum('026').description);
    await page.screenshot({ path: '/tmp/fakedex-pdf-description-desktop.png', fullPage: true, animations: 'disabled' });
    await page.goto(base + '#pokemon/039');
    await page.getByRole('heading', { name: nameOf('039'), exact: true }).waitFor();
    assert.equal(await page.locator('.summary-table .missing-value').count(), ['category', 'ability', 'height', 'weight'].filter((field) => byNum('039')[field] == null).length + (byNum('039').pokemonTypes.length === 0 ? 1 : 0));
    const searchText = byNum('001').name.slice(0, 5).toLowerCase();
    await page.getByRole('searchbox').fill(searchText);
    await page.getByRole('heading', { name: /Every species/ }).waitFor();
    assert.equal(await page.locator('.catalog-card').count(), catalog.filter((pokemon) => pokemon.name.toLowerCase().includes(searchText)).length);
    await page.getByRole('searchbox').fill('not-a-pokemon');
    await page.getByRole('heading', { name: 'No Pokémon found' }).waitFor();
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    assert.equal(await page.locator('.catalog-card').count(), catalog.length);
    await page.getByRole('combobox').selectOption('fire');
    const count = await page.locator('.catalog-card').count();
    assert.equal(count, catalog.filter((pokemon) => typesOf(pokemon).includes('fire')).length);
    await page.goto(base + 'fakedex.html');
    await page.locator('.catalog-card').first().waitFor();
    await page.goto(base + '#pokemon/162');
    for (const width of [760, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await imageReady();
      await noOverflow();
      for (const name of ['Previous Pokémon', 'Next Pokémon', `${firstForm('162').label} shiny appearance`]) {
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
    await page.getByRole('searchbox').fill(catalog.at(-1).num);
    assert.equal(await page.locator('.catalog-card').count(), 1);
    await page.locator('.catalog-card').click();
    await page.getByRole('heading', { name: displayName(catalog.at(-1).name), exact: true }).waitFor();
    await imageReady();
    await noOverflow();
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(base + '#pokemon/001');
    const evolution = page.getByRole('region', { name: 'Evolution chain', exact: true });
    for (const stage of byNum('001').evolution.filter((stage) => stage.level)) await evolution.getByText(`Level ${stage.level}`, { exact: true }).waitFor();
    assert.equal(await evolution.locator('.evolution-connector').count(), byNum('001').evolution.length - 1);
    assert.deepEqual(await evolution.locator('.evolution-types img').evaluateAll((images) => images.map((image) => image.alt)), byNum('001').evolution.flatMap((stage) => typesOf(byNum(stage.num))));
    await evolution.screenshot({ path: '/tmp/fakedex-evolution-desktop.png' });
    await page.goto(base + '#pokemon/028');
    assert.equal(await evolution.locator('.evolution-list').count(), 1);
    await evolution.getByRole('combobox', { name: 'Evolution path', exact: true }).selectOption('1');
    await evolution.getByText(byNum('028').evolution.find((stage) => stage.num === '030').method, { exact: true }).waitFor();
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      for (const num of ['001', '076', '117', '162']) {
        await page.goto(base + '#pokemon/' + num);
        await page.getByRole('region', { name: 'Evolution chain', exact: true }).waitFor();
        await noOverflow();
      }
    }
    assert.deepEqual(await evolution.locator('.evolution-arrows span').allTextContents(), ['→', '←']);
    await evolution.getByRole('button', { name: `View ${nameOf('162')}`, exact: true }).nth(1).click();
    await page.getByRole('heading', { name: nameOf('162'), exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: `${firstForm('162').label} appearance`, exact: true }).getAttribute('aria-pressed'), 'true');
    await evolution.getByRole('button', { name: `View ${nameOf('162')}`, exact: true }).nth(0).click();
    await page.getByRole('heading', { name: nameOf('162'), exact: true }).waitFor();
    assert.equal(await page.locator('.artwork-caption').innerText(), byNum('162').baseFormLabel);
    await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
    assert.equal(await page.locator('.artwork-caption').innerText(), `${byNum('162').baseFormLabel} · Shiny`);
    await page.getByRole('button', { name: 'Original appearance', exact: true }).click();
    await evolution.screenshot({ path: '/tmp/fakedex-evolution-forms-mobile.png' });
    await page.goto(base + '#pokemon/083');
    await page.getByRole('heading', { name: nameOf('083'), exact: true }).waitFor();
    assert.deepEqual(await page.locator('.summary-table dd').nth(1).locator('img').evaluateAll((images) => images.map((image) => image.alt)), typesOf(byNum('083')));
    assert.equal(await page.locator('.summary-table dd').nth(3).innerText(), byNum('083').ability);
    for (const num of ['099', '125']) {
      const name = nameOf(num);
      const method = byNum(num).evolution.find((stage) => stage.method).method;
      await page.goto(base + '#pokemon/' + num);
      await page.getByRole('heading', { name, exact: true }).waitFor();
      await evolution.getByText(method, { exact: true }).waitFor();
      await noOverflow();
    }
    await page.goto(base + '#pokemon/162');
    await page.getByRole('button', { name: `${firstForm('162').label} appearance`, exact: true }).click();
    assert.equal(await page.locator('.summary-table dd').nth(2).innerText(), firstForm('162').category);
    for (const num of ['025', '029', '065', '093', '100', '145', '149', '152', '165']) {
      await page.goto(base + '#pokemon/' + num);
      await imageReady();
      await noOverflow();
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      for (const num of ['093', '094']) {
        await page.goto(base + '#pokemon/' + num);
        await imageReady();
        assert.ok((await artworkPath()).endsWith(byNum(num).img));
        const frame = await page.locator('.pokemon-artwork').getAttribute('viewBox');
        if (frame) assert.ok(frame.split(' ').map(Number).every(Number.isFinite) && frame.split(' ').slice(2).every((value) => Number(value) > 0));
        await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
        await imageReady();
        assert.ok((await artworkPath()).endsWith(byNum(num).shiny));
        const shinyFrame = await page.locator('.pokemon-artwork').getAttribute('viewBox');
        if (shinyFrame) assert.ok(shinyFrame.split(' ').map(Number).every(Number.isFinite) && shinyFrame.split(' ').slice(2).every((value) => Number(value) > 0));
        await noOverflow();
        await page.locator('.artwork-stage').screenshot({ path: `/tmp/fakedex-${num}-shiny-${width}.png` });
      }
    }
    for (const num of ['120', '141', '142', '143', '144', '145']) {
      await page.goto(base + '#pokemon/' + num);
      await imageReady();
      assert.ok((await artworkPath()).endsWith(byNum(num).img));
      const frame = await page.locator('.pokemon-artwork').getAttribute('viewBox');
      if (frame) assert.equal(frame.split(' ').length, 4);
      await page.getByRole('button', { name: 'Shiny appearance', exact: true }).click();
      await imageReady();
      assert.ok((await artworkPath()).endsWith(byNum(num).shiny));
      await noOverflow();
      if (['120', '141', '145'].includes(num)) await page.locator('.artwork-stage').screenshot({ path: `/tmp/fakedex-corrected-${num}.png`, animations: 'disabled' });
    }
    for (const width of [1440, 760, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      await page.goto(base + '#pokemon/068');
      await page.getByRole('heading', { name: nameOf('068'), exact: true }).waitFor();
      assert.equal(await evolution.locator('.evolution-card').count(), 2);
      for (const [index, form] of byNum('068').forms.entries()) {
        await page.getByRole('combobox', { name: 'Choose appearance' }).selectOption(formVariantId(form));
        await imageReady();
        assert.ok((await artworkPath()).endsWith(form.img));
        assert.equal(await page.locator('.artwork-caption').innerText(), form.label);
        assert.deepEqual(await page.locator('.summary-table dd').nth(1).locator('img').evaluateAll((images) => images.map((image) => image.alt)), typesOf(form));
        for (const [index, field] of [[2, 'category'], [3, 'ability'], [4, 'height'], [5, 'weight']]) {
          assert.equal(await page.locator('.summary-table dd').nth(index).innerText(), form[field] ?? 'Not specified');
        }
        assert.equal(await evolution.locator('.evolution-forms [aria-current="true"]').count(), 1);
        assert.equal(await evolution.getByRole('combobox', { name: 'Compare form', exact: true }).inputValue(), String(index));
        await noOverflow();
        for (const selector of ['.variant-bar', '.summary', '.artwork-stage', '.evolution-forms']) {
          const box = await page.locator(selector).boundingBox();
          assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, `${selector} clipped at ${width}px`);
        }
      }
      await evolution.getByRole('combobox', { name: 'Compare form', exact: true }).selectOption('0');
      assert.equal(await page.getByRole('combobox', { name: 'Choose appearance' }).inputValue(), formVariantId(byNum('068').forms[0]));
      await evolution.getByRole('button', { name: 'Next form', exact: true }).click();
      assert.equal(await page.getByRole('combobox', { name: 'Choose appearance' }).inputValue(), formVariantId(byNum('068').forms[1 % byNum('068').forms.length]));
      const formsHeight = (await evolution.boundingBox()).height;
      assert.ok(formsHeight < (width <= 760 ? 600 : 340), `Forms section too tall: ${formsHeight}px at ${width}px`);
      if ([1440, 390].includes(width)) await evolution.screenshot({ path: `/tmp/fakedex-compact-rotom-${width}.png`, animations: 'disabled' });
      if (width === 390) await page.screenshot({ path: '/tmp/fakedex-rotom-forms-mobile.png', fullPage: true, animations: 'disabled' });
      await page.goto(base + '#pokemon/124');
      await page.getByRole('heading', { name: nameOf('124'), exact: true }).waitFor();
      const genderImages = [[firstForm('124').label, formImage('124', firstForm('124')), false], [byNum('124').baseFormLabel, byNum('124').img, false],
        [firstForm('124').label, formImage('124', firstForm('124'), true), true], [byNum('124').baseFormLabel, byNum('124').shiny, true]].filter(([, file]) => file);
      for (const [label, file, shiny] of genderImages) {
        await page.getByRole('button', { name: `${label}${shiny ? ' shiny' : ''} appearance`, exact: true }).click();
        await imageReady();
        assert.ok((await artworkPath()).endsWith(file));
        assert.equal(await page.locator('.artwork-caption').innerText(), `${label}${shiny ? ' · Shiny' : ''}`);
        const displayed = label === firstForm('124').label ? firstForm('124') : byNum('124');
        assert.equal(await page.locator('.summary-table dd').nth(3).innerText(), displayed.ability ?? 'Not specified');
        assert.equal(await evolution.locator('.evolution-forms .evolution-connector').count(), 0);
        await noOverflow();
        if (shiny && width === 390) await page.locator('.artwork-stage').screenshot({path: `/tmp/fakedex-oinkologne-${label.toLowerCase()}-shiny.png`, animations: 'disabled'});
      }
      if (width === 390) await page.screenshot({ path: '/tmp/fakedex-gender-mobile.png', fullPage: true, animations: 'disabled' });
      await page.goto(base + '#pokemon/076');
      assert.equal(await evolution.locator('.evolution-list').count(), 1);
      assert.equal(await evolution.locator('.evolution-card').count(), 2);
      const paths = evolutionPaths('076');
      for (let index = 0; index < paths.length; index++) {
        await evolution.getByRole('combobox', { name: 'Evolution path', exact: true }).selectOption(String(index));
        assert.equal(await evolution.locator('.evolution-card').last().getAttribute('aria-label'), `View ${displayName(paths[index].at(-1).name)}`);
        assert.equal(await evolution.locator('.evolution-card').count(), paths[index].length);
      }
      await evolution.getByRole('button', { name: 'Next evolution path', exact: true }).click();
      assert.equal(await evolution.getByRole('combobox', { name: 'Evolution path', exact: true }).inputValue(), '0');
      const pathHeight = (await evolution.boundingBox()).height;
      assert.ok(pathHeight < (width <= 760 ? 600 : 340), `Evolution section too tall: ${pathHeight}px at ${width}px`);
      if ([1440, 390].includes(width)) await evolution.screenshot({ path: `/tmp/fakedex-compact-eevee-${width}.png`, animations: 'disabled' });
      await evolution.getByRole('button', { name: `View ${nameOf('077')}`, exact: true }).click();
      await page.getByRole('heading', { name: nameOf('077'), exact: true }).waitFor();
      assert.equal(await evolution.getByRole('combobox', { name: 'Evolution path', exact: true }).inputValue(), '0');
    }
    for (const num of ['046', '085', '086', '110', '124']) {
      await page.goto(base + '#pokemon/' + num);
      await page.getByRole('heading', { name: nameOf(num), exact: true }).waitFor();
      const paths = evolutionPaths(num);
      for (const [index, chain] of paths.entries()) {
        if (paths.length > 1) await evolution.getByRole('combobox', { name: 'Evolution path', exact: true }).selectOption(String(index));
        assert.equal(await evolution.locator('.evolution-list').first().locator('.evolution-card').count(), chain.length);
        for (const stage of chain.slice(1)) {
          const condition = [stage.level && `Level ${stage.level}`, stage.method].filter(Boolean).join(' · ');
          if (condition) await evolution.getByText(condition, { exact: true }).waitFor();
        }
      }
      await noOverflow();
    }
    assert.deepEqual(errors, []);
    console.log('Passed: production subdirectory, desktop/mobile (320/390/760/1440px), navigation, wraparound, keyboard, evolutions, forms, variants, search, filters, legacy catalog URL, images and console.');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
