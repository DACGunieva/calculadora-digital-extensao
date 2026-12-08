import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('avisos rotineiros não ocupam espaço, mas desconexão e falha preservam alerta acessível',()=>{
  const base=new URL('../',import.meta.url);
  const app=readFileSync(new URL('app.js',base),'utf8');
  const css=readFileSync(new URL('styles.css',base),'utf8');
  const html=readFileSync(new URL('index.html',base),'utf8');
  assert.match(css,/#statusConexao:not\(\[data-offline="true"\]\), #statusCacheOffline:not\(\[data-warning="true"\]\)\s*\{[^}]*position:absolute!important[^}]*clip-path:inset\(50%\)/);
  assert.match(css,/\.conectividade-status\[data-warning="true"\]/);
  for(const id of ['statusConexao','statusCacheOffline']) assert.match(html,new RegExp('id="'+id+'"[^>]*role="status"[^>]*aria-live="polite"'));
  const i=app.indexOf('function atualizarConectividade()'), j=app.indexOf("window.addEventListener('online'",i);
  const k=app.indexOf('function informarCacheOffline('), l=app.indexOf('async function cacheOfflineCompleto(',k);
  const estados={statusConexao:{dataset:{}},statusCacheOffline:{dataset:{}}};
  const ctx={navigator:{onLine:true},document:{getElementById:id=>estados[id]}};
  vm.runInNewContext(app.slice(i,j)+app.slice(k,l)+';atualizarConectividade();informarCacheOffline("pronto");',ctx);
  assert.equal(estados.statusConexao.dataset.offline,'false');assert.equal(estados.statusCacheOffline.dataset.warning,'false');
  ctx.navigator.onLine=false;vm.runInNewContext(app.slice(i,j)+app.slice(k,l)+';atualizarConectividade();informarCacheOffline("erro",true);',ctx);
  assert.equal(estados.statusConexao.dataset.offline,'true');assert.equal(estados.statusCacheOffline.dataset.warning,'true');
  ctx.navigator.onLine=true;vm.runInNewContext(app.slice(i,j)+app.slice(k,l)+';atualizarConectividade();informarCacheOffline("pronto");',ctx);
  assert.equal(estados.statusConexao.dataset.offline,'false');assert.equal(estados.statusCacheOffline.dataset.warning,'false');
});
