import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { LANGUAGES } from '../src/i18n/catalogs.js';
import { pathForLocale } from '../src/i18n/routing.js';

const siteRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const outputRoot = join(siteRoot, 'out');
const reservation = createServer();
await new Promise((resolvePort, reject) => {
  reservation.once('error', reject);
  reservation.listen(0, '127.0.0.1', resolvePort);
});
const port = reservation.address().port;
await new Promise((resolveClose, reject) => reservation.close((error) => error ? reject(error) : resolveClose()));
const origin = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [
  join(siteRoot, 'node_modules/wrangler/bin/wrangler.js'),
  'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0',
], {
  cwd: siteRoot,
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', BROWSER: 'none' },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: process.platform !== 'win32',
});
let logs = '';
let failure;
child.stdout.on('data', (data) => { logs = (logs + data).slice(-12000); });
child.stderr.on('data', (data) => { logs = (logs + data).slice(-12000); });
child.on('error', (error) => { failure = error; });
const exited = new Promise((resolveExit) => child.once('exit', resolveExit));

async function request(path) {
  return fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
}

try {
  const deadline = Date.now() + 30000;
  let ready = false;
  while (Date.now() < deadline) {
    if (failure) throw failure;
    assert.equal(child.exitCode, null, 'Wrangler exited before becoming ready');
    try {
      const response = await request('/');
      if (response.status === 200) { ready = true; break; }
    } catch { /* Expected while the local worker starts. */ }
    await delay(200);
  }
  assert.ok(ready, 'Local Wrangler did not start within 30 seconds');

  const pages = ['home', 'pricing', 'docs', 'screenshots', 'donate'];
  for (const { code } of LANGUAGES) {
    for (const page of pages) {
      const path = pathForLocale(code, page);
      const response = await request(path);
      assert.equal(response.status, 200, `${code} ${page} ${path}`);
      assert.ok(response.headers.get('content-type')?.includes('text/html'), `HTML content type ${path}`);
      const relative = path.replace(/^\//, '');
      const diskPath = join(outputRoot, relative, 'index.html');
      const body = Buffer.from(await response.arrayBuffer());
      assert.ok(body.equals(await readFile(diskPath)), `Response matches exported bytes ${path}`);
    }
  }

  const assets = [
    ['/assets/site.css', 'assets/site.css', 'text/css'],
    ['/assets/9ns-nodes.svg', 'assets/9ns-nodes.svg', 'image/svg+xml'],
    ['/assets/dns-9ns.jpg', 'assets/dns-9ns.jpg', 'image/jpeg'],
    ['/assets/batman.gif', 'assets/batman.gif', 'image/gif'],
    ['/screenshot/main.png', 'screenshot/main.png', 'image/png'],
    ['/screenshot/First%20Start%20Wizard.png', 'screenshot/First Start Wizard.png', 'image/png'],
    ['/screenshot/Create%20DNS%20Server.png', 'screenshot/Create DNS Server.png', 'image/png'],
    ['/screenshot/Add%20DNS%20Server.png', 'screenshot/Add DNS Server.png', 'image/png'],
    ['/screenshot/Personal%20DNS%20Servers.png', 'screenshot/Personal DNS Servers.png', 'image/png'],
    ['/screenshot/DNS%20Checker.png', 'screenshot/DNS Checker.png', 'image/png'],
    ['/screenshot/Pools.png', 'screenshot/Pools.png', 'image/png'],
    ['/screenshot/Add%20DNS%20Server%20Pool.png', 'screenshot/Add DNS Server Pool.png', 'image/png'],
    ['/screenshot/Rules.png', 'screenshot/Rules.png', 'image/png'],
    ['/screenshot/Add%20Routing%20Rule.png', 'screenshot/Add Routing Rule.png', 'image/png'],
    ['/screenshot/Public%20DNS%20Resolvers%20%26%20Anonymized%20Relays%20Browser.png', 'screenshot/Public DNS Resolvers & Anonymized Relays Browser.png', 'image/png'],
    ['/screenshot/DNS%20Query%20Inspector.png', 'screenshot/DNS Query Inspector.png', 'image/png'],
    ['/screenshot/System%20Log.png', 'screenshot/System Log.png', 'image/png'],
    ['/screenshot/Setting-General.png', 'screenshot/Setting-General.png', 'image/png'],
    ['/screenshot/Setting%20-%20DNS%20Server.png', 'screenshot/Setting - DNS Server.png', 'image/png'],
    ['/robots.txt', 'robots.txt', 'text/plain'],
    ['/sitemap.xml', 'sitemap.xml', 'xml'],
  ];
  for (const [path, file, type] of assets) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.ok(response.headers.get('content-type')?.includes(type), `Content type ${path}`);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(await readFile(join(outputRoot, file))), `Asset bytes ${path}`);
  }

  for (const path of ['/pricing', '/docs', '/screenshots', '/fr', '/fr/docs', '/ar/pricing']) {
    const response = await request(`${path}?from=smoke`);
    assert.ok([301, 302, 307, 308].includes(response.status), `Expected trailing-slash redirect: ${path}`);
    const location = new URL(response.headers.get('location'), origin);
    assert.equal(location.origin, origin);
    assert.equal(location.pathname, `${path.split('?')[0]}/`);
    assert.equal(location.search, '?from=smoke');
  }

  for (const path of ['/not-a-page', '/zz/', '/package.json', '/wrangler.jsonc', '/README.md', '/tools/check.mjs', '/.env']) {
    const response = await request(path);
    assert.equal(response.status, 404, `Missing/private path ${path}`);
    assert.ok((await response.text()).includes('That page isn’t here.'), `Custom English 404 ${path}`);
  }
  console.log(`HTTP smoke checks passed: ${LANGUAGES.length * pages.length} localized pages, shared assets, redirects, and custom 404 behavior.`);
} catch (error) {
  console.error(logs);
  throw error;
} finally {
  if (child.pid && child.exitCode === null) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', timeout: 5000 });
    } else {
      try { process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
    }
    await Promise.race([exited, delay(5000)]);
  }
}
