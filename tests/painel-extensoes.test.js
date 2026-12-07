import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('entrada no ponto do i mantém crédito íntegro e é acessível', () => {
  assert.match(html, /Er<span class="credito-i">i<a class="credito-pingo-admin" href="https:\/\/certificados-dacg\.onrender\.com\/admin\/extensoes" aria-label="Abrir painel administrativo de extensões"/);
  assert.match(html.replace(/<[^>]*>/g, ''), /Criador: Erick de Oliveira Martins · DACG/);
  assert.match(css, /\.credito-pingo-admin:focus-visible/);
  assert.match(css, /\.credito-pingo-admin\{[^}]*width:24px;height:24px/);
  assert.doesNotMatch(sw, /admin\/extensoes|docs\.google\.com/);
  assert.doesNotMatch(html, /docs\.google\.com\/spreadsheets|admin_password|admin_totp_secret/);
});
