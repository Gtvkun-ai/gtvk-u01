import { execSync } from 'node:child_process';

function run(cmd) {
  execSync(cmd, { stdio: 'inherit' });
}

const msg = process.argv.slice(2).join(' ').trim() || `chore: deploy ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;

run('node tools/bump-cache.mjs');
run('npm test');
run('git add -A');

const status = execSync('git status --porcelain', { encoding: 'utf8' }).trim();
if (!status) {
  console.log('[deploy] nothing new to commit.');
  process.exit(0);
}

run(`git commit -m ${JSON.stringify(msg)}`);
run('git push origin main');
console.log('[deploy] pushed to GitHub Pages (live in ~30-60s).');
