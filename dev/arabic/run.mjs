import { board } from './board.mjs';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, renameSync, mkdtempSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localize, translate } from './translate.mjs';

const root = fileURLToPath(new URL('../../src/', import.meta.url));
const apps = readFileSync(new URL('apps.txt', import.meta.url), 'utf8').trim().split(/\s+/);
const selected = process.argv.slice(2);
if (!selected.length || selected.some(name => !apps.includes(name))) {
  console.error('Choose one or more apps: ' + apps.join(', '));
  process.exit(1);
}
const read = path => readFileSync(path, 'utf8');
function change(path, search, replacement) {
  const source = read(path);
  if (!source.includes(search)) throw new Error('Unexpected source in ' + path);
  writeFileSync(path, source.replace(search, () => replacement));
}

function spreadsheet(src, record) {
  const en = join(src, 'locales/en');
  const ar = join(src, 'locales/ar');
  mkdirSync(ar);
  for (const file of readdirSync(en).filter(name => name.endsWith('.json'))) {
    const messages = {};
    for (const [key, value] of Object.entries(JSON.parse(read(join(en, file))))) {
      const translated = translate(value, 'spreadsheet');
      if (translated === value) continue;
      messages[key] = translated;
      record(value, translated);
    }
    if (Object.keys(messages).length) writeFileSync(join(ar, file), JSON.stringify(messages, null, 2) + '\n');
  }
  const dir = join(src, 'i18n');
  writeFileSync(join(dir, 'bundles/ar.js'), "export default import.meta.glob('../../locales/ar/*.json', { eager: true, import: 'default' });\n");
  change(join(dir, 'languages.js'), 'const LANGUAGES = Object.freeze([',
    "const LANGUAGES = Object.freeze([\n  Object.freeze({ id: 'ar', name: 'العربية', dir: 'rtl' }),");
  change(join(dir, 'index.js'), 'const LOADERS = {', "const LOADERS = {\n  ar: () => import('./bundles/ar.js'),");
  change(join(dir, 'index.js'), 'return negotiateLanguage(requested);', "return 'ar';");
}

for (const app of new Set(selected)) {
  const source = join(root, app);
  const dest = join(root, app + '-ar');
  if (existsSync(dest)) throw new Error('Destination exists. Move it first: ' + dest);
  const temp = mkdtempSync(join(root, '.arabic-'));
  let count = 0;
  const record = (key, value) => { if (key !== value) count++; };
  try {
    cpSync(source, temp, { recursive: true, filter: file =>
      !['node_modules', 'dist', 'coverage', '.git', '.vite', 'tmp'].includes(basename(file)) });
    const src = join(temp, 'src');
    if (app === 'spreadsheet') spreadsheet(src, record);
    else if (app === 'whiteboard') board(src, record);
    else {
      for (const file of readdirSync(src, { recursive: true })) {
        const path = file.replaceAll('\\', '/');
        if (!/\.(ts|js)$/.test(path) || /\.(min.js|d.ts)$/.test(path) ||
          /(^|\/)(vendor|engine|core|model|workers?|fixtures|tests|examples|samples|templates|presets)\//.test(path)) continue;
        const original = read(join(src, file));
        const result = localize(original, app + '/src/' + path, record);
        if (result !== original) writeFileSync(join(src, file), result);
      }
    }
    if (!count) throw new Error('No matching UI strings in ' + app);
    const entry = join(temp, 'index.html');
    const html = read(entry).replace(/>Skip to (main content|content|canvas)</g, value => ">" + translate(value.slice(1,-1)) + "<").replace(/<html\b([^>]*)>/i, (_, attr) =>
      '<html lang="ar"' + attr.replace(/\s+lang=["'][^"']*["']/ig, '') + '>');
    writeFileSync(entry, html);
    change(entry, '</head>', `<meta name="arabic-localization" content="Eng. Mowaffaq Kurdi">
    <style>
      :is(button, [role="menuitem"], [role="tab"], label, dialog h2, dialog p, .tooltip, [role="tooltip"]):lang(ar) {
        unicode-bidi: plaintext;
        letter-spacing: normal;
      }
    </style>
    <script type="module" src="/src/arabic-credit.js"></script>
  </head>`);
    writeFileSync(join(src, 'arabic-credit.js'), read(new URL('credit.js', import.meta.url)), { flag: 'wx' });
    renameSync(temp, dest);
    console.log(app + ': ' + count + ' UI strings -> ' + dest);
  } catch (error) {
    rmSync(temp, { recursive: true, force: true });
    throw error;
  }
}
