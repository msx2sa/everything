import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { catalog } from './translate.mjs';

export function board(src, record) {
  const path = join(src, 'i18n.js');
  const main = join(src, 'main.js');
  let code = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  const ui = readFileSync(main, 'utf8');
  const pairs = Object.fromEntries(Object.entries(catalog).filter(([key]) => {
    if (!code.includes('"' + key + '":') && !code.includes('\n  ' + key + ':')) return false;
    record(key, catalog[key]);
    return true;
  }));
  if (!code.includes('export function t(text, context) {') || !ui.includes('<option value="fr"'))
    throw new Error('Unknown whiteboard language controls');
  code = code.replace('export let language = "en";', 'export let language = "ar";')
    .replace('language = localStorage.getItem("whiteboard-language") === "fr" ? "fr" : "en";',
      'const saved = localStorage.getItem("whiteboard-language");\n  language = ["en", "fr"].includes(saved) ? saved : "ar";')
    .replace('language = value === "fr" ? "fr" : "en";', 'language = ["en", "fr"].includes(value) ? value : "ar";')
    .replace('export function t(text, context) {',
      'const arabic = new Map(Object.entries(' + JSON.stringify(pairs, null, 2) + '));\nexport function t(text, context) {\n  if (language === "ar") return arabic.get(text) ?? text;')
    .replace('language !== "fr" ||\n        (observer', 'language === "en" ||\n        (observer')
    .replace('language !== "fr" && renderedLanguage', 'language === "en" && renderedLanguage');
  writeFileSync(path, code);
  writeFileSync(main, ui.replace('<option value="fr"', '<option value="ar" lang="ar" ${language === "ar" ? "selected" : ""}>العربية</option><option value="fr"')
    .replace('chosen === "fr" ? "fr" : "en"', '["en", "fr"].includes(chosen) ? chosen : "ar"'));
}
