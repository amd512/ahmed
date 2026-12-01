import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const firmware = JSON.parse(read('data/firmware.json'));
const tools = JSON.parse(read('data/tools.json'));
const manifest = JSON.parse(read('manifest.webmanifest'));
const html = read('index.html');
const app = read('app.js');
const sw = read('sw.js');

assert.ok(Array.isArray(firmware.firmware_versions), 'firmware_versions must be an array');
assert.ok(Array.isArray(tools.tools), 'tools must be an array');
assert.ok(manifest.name && manifest.start_url, 'web manifest is missing required fields');

const firmwareVersions = firmware.firmware_versions.map(item => item.version);
assert.equal(new Set(firmwareVersions).size, firmwareVersions.length, 'duplicate firmware version');
for (const item of firmware.firmware_versions) {
  assert.match(item.version, /^\d+\.\d{2}$/, 'invalid firmware version: ' + item.version);
  assert.ok(['verified', 'pending_verification', 'unsupported'].includes(item.status), 'invalid firmware status: ' + item.version);
  assert.ok(Array.isArray(item.payloads), 'payloads must be an array: ' + item.version);
  assert.equal(typeof item.offline_ready, 'boolean', 'offline_ready must be boolean: ' + item.version);
}

const byVersion = new Map(firmware.firmware_versions.map(item => [item.version, item]));
assert.ok(byVersion.get('14.02')?.host_chain?.includes('Afterglow'), '14.02 host chain must be documented');
assert.ok(byVersion.get('7.50')?.host_chain?.includes('PSFree'), '7.x PSFree/Lapse chain must be documented');
assert.ok(byVersion.get('11.50')?.host_chain?.includes('Slopkit'), '11.50 Slopkit/Lapse chain must be documented');
assert.ok(byVersion.get('13.52')?.host_chain?.includes('Relapse'), '13.52 Relapse chain must be documented');
for (const item of firmware.firmware_versions) {
  if (item.host_chain) assert.ok(item.host_source_url?.startsWith('https://github.com/ArabPixel/WebKitty/'), 'host chain must cite upstream source: ' + item.version);
}
assert.ok(byVersion.get('14.01')?.host_chain?.includes('Afterglow'), '14.01 must follow the documented 14.00–14.02 WebKitty range');
assert.ok(!html.includes('الإصدار 14.01 غير مدرج'), 'host panel must not contradict the documented 14.00–14.02 range');
const goldhen = tools.tools.find(item => item.id === 'goldhen');
assert.ok(goldhen && goldhen.firmware.includes('11.00'), 'official GoldHEN compatibility must include 11.00');
assert.ok(!goldhen.firmware.some(version => Number(version) > 11.00), 'do not infer official GoldHEN support from external host chains');

const toolIds = tools.tools.map(item => item.id);
assert.equal(new Set(toolIds).size, toolIds.length, 'duplicate tool id');
for (const item of tools.tools) {
  assert.ok(item.name && item.category && item.description, 'tool is missing display fields: ' + item.id);
  for (const key of ['url', 'release_url', 'official_releases']) {
    if (item[key]) assert.equal(new URL(item[key]).protocol, 'https:', key + ' must use HTTPS: ' + item.id);
  }
}

const requiredIds = [
  'site-status', 'firmware', 'check-button', 'firmware-result', 'firmware-details',
  'tools-search', 'compatible-only', 'tool-filters', 'tools-list', 'tools-count',
  'tools-notice', 'check-offline', 'update-cache', 'offline-result', 'open-host', 'host-launch-info'
];
for (const id of requiredIds) assert.ok(html.includes('id="' + id + '"'), 'missing HTML element: ' + id);

const requiredAssets = [
  './', './index.html', './style.css', './app.js', './sw.js',
  './manifest.webmanifest', './guide-11.00.html', './404.html', './data/firmware.json', './data/tools.json'
];
// GitHub Pages deployment must publish a complete root-level static site.
assert.ok(fs.existsSync('index.html'), 'deployment artifact must contain root index.html');
assert.ok(fs.existsSync('.nojekyll'), 'deployment artifact must contain root .nojekyll');
assert.ok(fs.existsSync('404.html'), 'deployment artifact must contain the custom 404 page');
assert.ok(read('404.html').includes('href="./"'), '404 page must link back to the site root');
for (const asset of requiredAssets.filter(item => item !== './')) {
  assert.ok(fs.existsSync(asset.replace(/^\.\//, '')), 'deployment asset is missing: ' + asset);
}
for (const asset of requiredAssets) {
  assert.ok(sw.includes("'" + asset + "'"), 'service worker does not precache: ' + asset);
}
const cacheVersion = sw.match(/const CACHE='([^']+)'/)?.[1];
assert.ok(cacheVersion, 'service worker cache version missing');
assert.ok(app.includes("const CACHE_NAME='" + cacheVersion + "'"), 'app and service worker cache versions differ');
assert.ok(app.includes("navigator.serviceWorker.controller"), 'offline check must verify active service worker control');
assert.ok(app.includes("populateFirmwareOptions"), 'firmware catalog must support searchable filtering');
assert.ok(app.includes("firmwareSearch.addEventListener('input'"), 'firmware search must update the version list');
assert.ok(html.includes('id="firmware-search"'), 'firmware search input must exist in the interface');
assert.ok(html.includes('id="start-button"'), 'guided start button must exist in the interface');
assert.ok(app.includes("document.getElementById('start-button').addEventListener('click'"), 'guided start button must open firmware selection');
assert.ok(app.includes("أعد تحميل الصفحة لتفعيله"), 'service worker status must not claim control before it is active');
assert.ok(app.includes("updateHostLaunch(item)"), 'selected firmware must update the PS4 host launch panel');
assert.ok(app.includes("https://webkitty.arabpixel.net/"), 'host launch panel must use the upstream WebKitty host');
assert.ok(app.includes("getGoldhenCompatibility"), 'firmware details must show official GoldHEN compatibility separately');
assert.ok(app.includes("new URLSearchParams(location.search).get('fw')"), 'firmware selection must support shareable deep links');
assert.ok(app.includes("url.searchParams.set('fw',version)"), 'selected firmware must update the shareable URL');
assert.ok(app.includes("amd-ps4-shell-v14"), 'app must use the new cache version');
assert.ok(sw.includes("amd-ps4-shell-v14"), 'service worker must use the new cache version');
assert.ok(sw.includes("event.request.mode==='navigate'"), 'offline fallback must be limited to page navigation');
assert.ok(sw.includes("status:503"), 'missing offline assets must return an explicit unavailable response');


assert.ok(html.includes('guide-11.00.html'), 'main page must link to the 11.00 PPPwn guide');
const pppwnGuide = read('guide-11.00.html');
assert.ok(pppwnGuide.includes('FW=1100') && pppwnGuide.includes('--fw=1100'), '11.00 guide must use the exact PPPwn firmware target');
assert.ok(pppwnGuide.includes('متصفح PS4 وحده لا ينفّذ PPPwn'), '11.00 guide must distinguish browser hosts from PPPwn');
assert.ok(pppwnGuide.includes('https://github.com/SiSTR0/PPPwn/tree/goldhen'), '11.00 guide must cite SiSTR0 PPPwn source');
assert.ok(tools.tools.some(item => item.id === 'pppwn-goldhen' && item.firmware.includes('11.00')), 'PPPwn GoldHEN reference must include 11.00');

console.log('Amd.Ps4 validation passed');
console.log('Firmware records: ' + firmwareVersions.length);
console.log('Tool records: ' + toolIds.length);
console.log('Precached assets: ' + requiredAssets.length);
