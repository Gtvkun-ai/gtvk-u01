import { readFileSync, writeFileSync } from 'node:fs';

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const version = [
  now.getUTCFullYear(),
  pad(now.getUTCMonth() + 1),
  pad(now.getUTCDate()),
  pad(now.getUTCHours()),
  pad(now.getUTCMinutes()),
  pad(now.getUTCSeconds()),
].join('');

const htmlPath = 'index.html';
const html = readFileSync(htmlPath, 'utf8');
const updated = html
  .replace(/(href="styles\.css)(?:\?v=[^"]*)?(")/g, `$1?v=${version}$2`)
  .replace(/(src="script\.js)(?:\?v=[^"]*)?(")/g, `$1?v=${version}$2`);

writeFileSync(htmlPath, updated, 'utf8');
writeFileSync('version.json', `${JSON.stringify({ version }, null, 2)}\n`, 'utf8');
console.log(`[bump-cache] updated index.html & version.json -> v=${version}`);
