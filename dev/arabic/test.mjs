import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog, translate, localize } from './translate.mjs';

test('lookup preserves whitespace, ellipses and placeholders', () => {
  assert.equal(translate('  Save As… '), '  ' + catalog['Save as'] + '… ');
  assert.equal(translate('New\nSlide'), catalog['New slide']);
  assert.equal(translate('Open {name}'), 'Open {name}');
  assert.equal(translate('constructor'), 'constructor');
  assert.equal(new Set(Object.keys(catalog).map(key => key.toLowerCase())).size, Object.keys(catalog).length);
});
test('keep command identifiers, input values, shortcuts and document text', () => {
  const source = "const item = {id:'Open', value:'Open', text:'Open', shortcut:'Open', label:'Open'};";
  assert.equal(localize(source, 'documents/src/ui/menu.js'), source.replace("label:'Open'", 'label:' + JSON.stringify(catalog.Open)));
});
test('do not change a PDF tool id or icon', () => {
  const source = "const tabs = [['edit','Edit']]; stepButton('Undo','Undo',handler);";
  const result = localize(source, 'pdf/src/editor.js');
  assert.ok(result.includes("'edit'," + JSON.stringify(catalog.Edit)));
  assert.ok(result.includes(JSON.stringify(catalog.Undo) + ",'Undo',handler"));
});
test('photo markup keeps the original event target and user expression', () => {
  const source = 'const x = `<button data-command="file.save">Save</button><p>${name}</p>`;';
  assert.equal(localize(source, 'photo-studio/src/app/shell.ts'), source.replace('>Save<', '>' + catalog.Save + '<'));
});
