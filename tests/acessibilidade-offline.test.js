import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));

test('acessibilidade e conectividade sem coleta de dados',()=>{
  assert.match(html,/id="statusConexao"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.ok(app.includes("window.addEventListener('offline',atualizarConectividade)"));
  assert.ok(app.includes("window.addEventListener('online',atualizarConectividade)"));
  assert.ok(app.includes("navigator.onLine===false"));
  assert.ok(app.includes("Conexão sinalizada pelo navegador"));
  assert.ok(app.includes("LATEST_SUMMARY.imc=null;LATEST_SUMMARY.pfe=null;LATEST_SUMMARY.waist=null"));
});

test('copiar e imprimir IMC e cintura, sem PFE alterado',()=>{
  assert.ok(app.includes("kind==='imc'||kind==='waist'"));
  assert.ok(app.includes("data-print-result"));
  assert.ok(app.includes("function imprimirResumoLocal(kind)"));
  assert.ok(app.includes("if(!['imc','waist'].includes(kind)"));
  assert.ok(app.includes("window.print()"));
  assert.ok(app.includes("conteudo.textContent=LATEST_SUMMARY[kind]"));
  assert.ok(app.includes("resumo-copia-manual"));
  assert.ok(app.includes("Resumo educativo para cópia manual"));
  assert.ok(css.includes("#resumo-para-impressao"));
  assert.ok(css.includes("body:has(> #resumo-para-impressao)"));
});

test('PWA preserva cache exclusivamente de assets e versão coerente',()=>{
  const versao=pkg.version;
  assert.equal(versao,'2.8.20');
  assert.ok(html.includes('styles.css?v='+versao));
  assert.ok(html.includes('app.js?v='+versao));
  assert.ok(sw.includes('calculadora-extensao-static-v'+versao));
  assert.ok(sw.includes('ALLOWED_URLS'));
  assert.ok(sw.includes("event.request.method!=='GET'"));
  assert.ok(!sw.includes('LATEST_SUMMARY'));
  assert.ok(!sw.includes('localStorage'));
});

test('status acessível confirma ativação real do cache sem tocar nas fórmulas',()=>{
  assert.match(html,/id="statusCacheOffline"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.ok(app.includes("navigator.serviceWorker.ready"));
  assert.ok(app.includes("Recursos da calculadora preparados para próximas visitas offline"));
  assert.ok(app.includes("Cache offline não confirmado neste navegador"));
  assert.ok(app.includes("Este navegador ou contexto não oferece instalação offline"));
  assert.ok(!sw.includes("statusCacheOffline"));
});


test('novo atendimento global apaga as três ferramentas e o resumo de impressão',()=>{
  assert.match(html,/id="limparTodosAtendimentos"/);
  assert.match(html,/id="statusLimpezaAtendimentos" role="status" aria-live="polite"/);
  const inicio=app.indexOf('function limparTodosAtendimentos(){');
  const fim=app.indexOf("window.addEventListener('pageshow',limparTodosAtendimentos);",inicio);
  assert.ok(inicio>=0&&fim>inicio);
  const apagados=[],erros=[],elementos={};
  for(const kind of ['imc','pfe','waist']){
    elementos[kind+'-form']={reset:()=>apagados.push(kind)};
    elementos[kind+'-result']={innerHTML:'dado fictício'};
  }
  elementos['resumo-para-impressao']={remove:()=>apagados.push('print')};
  elementos.statusLimpezaAtendimentos={textContent:'anterior'};
  const resumo={imc:'a',pfe:'b',waist:'c'};
  const executar=new Function('$','profileToggle','INITIAL_IMC','INITIAL_PFE','INITIAL_WAIST','LATEST_SUMMARY','showError',
    app.slice(inicio,fim)+'; limparTodosAtendimentos();');
  executar(id=>elementos[id],()=>{},'IMC','PFE','CINTURA',resumo,(id,msg)=>erros.push([id,msg]));
  assert.deepEqual(apagados,['imc','pfe','waist','print']);
  assert.deepEqual(resumo,{imc:null,pfe:null,waist:null});
  assert.equal(elementos['imc-result'].innerHTML,'IMC');
  assert.equal(elementos['pfe-result'].innerHTML,'PFE');
  assert.equal(elementos['waist-result'].innerHTML,'CINTURA');
  assert.deepEqual(erros,[['imc-error',''],['pfe-error',''],['waist-error','']]);
  assert.equal(elementos.statusLimpezaAtendimentos.textContent,'');
});
