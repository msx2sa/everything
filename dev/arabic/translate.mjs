import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import MagicString from 'magic-string';

export const catalog = JSON.parse(readFileSync(new URL('ar.json', import.meta.url)));
const office = JSON.parse(readFileSync(new URL('office.json', import.meta.url)));
const lookup = new Map(Object.entries(catalog).map(([key, value]) => [key.toLowerCase(), value]));
export function translate(text, app = '') {
  const match = /^(\s*)([\s\S]*?)(…|\.\.\.|:)?(\s*)$/u.exec(text);
  if (!match) return text;
  const [, space, key, suffix, end] = match;
  const normalized = key.replace(/\s+/g, ' ');
  const result = Object.hasOwn(office[app] || {}, normalized) ? office[app][normalized] : lookup.get(normalized.toLowerCase());
  return result ? space + result + (suffix || '') + end : text;
}

const displayKeys = new Set(['data-tip', 'aria-label', 'ariaLabel', 'aria-description', 'placeholder', 'tooltip',
  'title', 'label', 'confirmLabel', 'cancelLabel', 'okLabel', 'buttonLabel', 'emptyText', 'textContent']);
const htmlTags = /^(button|a|span|h[1-6]|p|label|strong|small|div|li|summary|legend|th|b|em|option|section|header)([.#]|$)/;
function isDisplay(node, parent, grand, file) {
  if (file === 'presentation/src/main.js' && ['Group', 'Ungroup'].includes(node.value)) return false;
  if (parent.type === 'ArrayExpression') {
    const index = parent.elements.indexOf(node);
    const key = parent.elements[0]?.value;
    if (file === 'pdf/src/editor.js' && index === 1)
      return ['fit', 'page', 'all', 'edit', 'comment', 'export', 'fill-sign'].includes(key);
    if (file === 'presentation/src/main.js')
      return (index === 0 && ['File','Edit','View','Insert','Format','Arrange','Slide','Tools','Slide Show','Help'].includes(key)
        && ['Identifier', 'CallExpression'].includes(parent.elements[1]?.type)) || (index === 2 && node.value === 'Not saved yet');
  }
  if (parent.type === 'ObjectProperty' && parent.value === node && !parent.computed) {
    const key = parent.key.name ?? parent.key.value;
    if (file.endsWith('/classic-menus.js') && grand?.type === 'ObjectExpression' &&
        grand.properties.some(p => p.key?.name === 'file' && p.value?.value === 'File')) return true;
    if (key === 'text' && /^documents\/src\/(ui\/canvas-chrome|views\/format-area)\.js$/.test(file)) return true;
    return displayKeys.has(key);
  }
  if (parent.type === 'AssignmentExpression' && parent.right === node && parent.left.type === 'MemberExpression')
    return ['textContent', 'title', 'ariaLabel', 'placeholder'].includes(parent.left.property.name);
  if (parent.type !== 'CallExpression') return false;
  const index = parent.arguments.indexOf(node);
  const first = parent.arguments[0]?.value;
  if (parent.callee.property?.name === 'setAttribute')
    return index === 1 && displayKeys.has(first);
  const name = parent.callee.name;
  if (['el', 'h'].includes(name) && index > 0 && htmlTags.test(first || '')) {
    if (/^option/.test(first) && !parent.arguments[1]?.properties?.some(p => p.key?.name === 'value')) return false;
    return true;
  }
  if (file.endsWith('/classic-menus.js') && ['opt', 'control'].includes(name)) return index === 1;
  if (file.endsWith('/classic-menus.js') && name === 'sub') return index === 0;
  if (file.startsWith('documents/src/') && ['command', 'menuButton'].includes(name ?? parent.callee.property?.name)) return index === 0;
  if (file === 'documents/src/main.js' && name === 'errorView') return index === 0 || index === 1;
  if (file === 'presentation/src/main.js' && ['button', 'quick', 'menuFor'].includes(name)) return index === 0;
  if (file.startsWith('photo-studio/src/features/') && ['lcmd','cmd'].includes(name)) return index === 1;
  if (file === 'pdf/src/editor.js' && ['button', 'stepButton', 'withShortcut'].includes(name)) return index === 0;
  return index === 0 && ['toast', 'announce', 'alert', 'confirm', 'createTextNode'].includes(name);
}

export function localize(code, file, record = () => {}) {
  const options = { sourceType: 'unambiguous', plugins: file.endsWith('.ts') ? ['typescript'] : [] };
  const tree = parse(code, options);
  const output = new MagicString(code);
  function render(value) {
    const next = translate(value);
    record(value, next);
    return next;
  }
  function visit(node, parent, grand) {
    if (node?.type === 'TemplateElement' && file.startsWith('photo-studio/src/') &&
        /\/(shell|start-screen|layer-tools|dialog|toolbar|panel|welcome|home)\.ts$/.test(file)) {
      const raw = code.slice(node.start, node.end);
      const html = raw.replace(/(^|>)([^<>]+?)(?=<|$)/g, (_, start, value) => start + render(value))
        .replace(/(aria-label|title|placeholder)="([^"]+)"/g, (_, attr, value) => attr + '="' + render(value) + '"');
      if (raw !== html) output.overwrite(node.start, node.end, html);
    }
    if (!node?.type) return;
    if (node.type === 'StringLiteral' && parent && (isDisplay(node, parent, grand, file) ||
        (file === 'documents/src/views/editor.js' && node.value === 'Sign in to save') ||
        (file === 'pdf/src/editor.js' && ['Find in PDF', 'Local file', 'Sign in to save',
          'Click to select, drag to move, or double-click text to edit.'].includes(node.value)) ||
        (file === 'pdf/src/shell/tools-panel.js' && node.value === 'All tools') ||
        (file === 'presentation/src/main.js' && node.value === 'Sign in to save') ||
        (file === 'video-studio/src/ui/home.js' && ['Guest','Saved in this browser only'].includes(node.value)))) {
      const result = translate(node.value, file.split('/')[0]);
      record(node.value, result);
      if (result !== node.value) output.overwrite(node.start, node.end, JSON.stringify(result));
      return;
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const child of value) visit(child, node, parent);
      else if (value?.type) visit(value, node, parent);
    }
  }
  visit(tree);
  const result = output.toString();
  if (result !== code) parse(result, options);
  return result;
}
