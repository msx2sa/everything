import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const apps = readFileSync(new URL('apps.txt', import.meta.url), 'utf8').trim().split(/\s+/);
const menu = createInterface({ input: process.stdin, output: process.stdout });
apps.forEach((name, i) => console.log(String(i + 1).padStart(2) + '. ' + name));
const answer = await menu.question('Choose an app number: ');
menu.close();
const app = apps[Number(answer) - 1];
if (!app) throw new Error('Invalid app number');
const cwd = fileURLToPath(new URL('../../src/' + app + '-ar/', import.meta.url));
if (!existsSync(cwd)) {
  execFileSync(process.execPath, [fileURLToPath(new URL('run.mjs', import.meta.url)), app], { stdio: 'inherit' });
}
if (!existsSync(cwd + 'src/arabic-credit.js')) throw new Error('Unrecognized folder: ' + cwd);
function npm(...args) {
  const win = process.platform === 'win32';
  execFileSync(win ? 'cmd.exe' : 'npm', win ? ['/d', '/c', 'npm.cmd', ...args] : args, { cwd, stdio: 'inherit' });
}
if (!existsSync(cwd + 'node_modules/vite/package.json')) {
  npm(existsSync(cwd + 'package-lock.json') ? 'ci' : 'install', '--no-audit', '--no-fund');
}
const scripts = JSON.parse(readFileSync(cwd + 'package.json', 'utf8')).scripts;
if (scripts.dev.includes('npm run build:worker')) npm('run', 'build:worker');
execFileSync(process.execPath, [cwd + 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--open'], { cwd, stdio: 'inherit' });
