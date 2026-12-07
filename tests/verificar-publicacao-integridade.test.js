import test from 'node:test';
import assert from 'node:assert/strict';
import { verificarPublicacao } from '../scripts/verificar-publicacao.mjs';

function mockPublico(codigoAtual = 'export const build = "novo";') {
  const seen = [];
  const payload = new Map([
    ['/', '<link href="./styles.css?v=2.8.16"><script src="./app.js?v=2.8.16"></script>'],
    ['/sw.js', "const CACHE_NAME='calculadora-extensao-static-v2.8.16';"],
    ['/app.js', codigoAtual],
  ]);
  const fetcher = async url => {
    seen.push(url.pathname);
    const txt = payload.get(url.pathname);
    return { ok: txt !== undefined, status: txt === undefined ? 404 : 200,
      text: async () => txt };
  };
  return { fetcher, seen };
}

test('integridade compara arquivo real mesmo que versão publicada seja igual', async () => {
  const atual = mockPublico();
  const r = await verificarPublicacao({
    origem: 'https://calculadora-digital-extensao.onrender.com',
    versao: '2.8.16', fetcher: atual.fetcher,
    arquivosEsperados: {'/app.js': 'export const build = "novo";'},
  });
  assert.equal(r.verificacoes.conteudo_publicado, true);
  assert.deepEqual(atual.seen.sort(), ['/', '/app.js', '/sw.js']);
});

test('integridade detecta Render desatualizado sem incremento de versão', async () => {
  const antiga = mockPublico('export const build = "antigo";');
  await assert.rejects(() => verificarPublicacao({
    origem: 'https://calculadora-digital-extensao.onrender.com',
    versao: '2.8.16', fetcher: antiga.fetcher,
    arquivosEsperados: {'/app.js': 'export const build = "novo";'},
  }), /Conteúdo público diverge do GitHub: \/app\.js/);
});

test('monitor não usa endpoints administrativos nem caminhos arbitrários', async () => {
  const publico = mockPublico();
  await assert.rejects(() => verificarPublicacao({
    origem: 'https://calculadora-digital-extensao.onrender.com',
    versao: '2.8.16', fetcher: publico.fetcher,
    arquivosEsperados: {'/api/certificados': 'não autorizado'},
  }), /Lista pública de arquivos/);
  assert.deepEqual(publico.seen.sort(), ['/', '/sw.js']);
});

test('materiais públicos conferidos byte a byte sem interpretar PDF como texto', async () => {
  const base = mockPublico();
  const caminho = '/materiais/parametros-de-estudo-extensao.pdf';
  const bytes = Buffer.from([0x25, 0x50, 0x44, 0x46, 0xff]);
  const fetcher = async url => url.pathname === caminho
    ? {ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(bytes).buffer}
    : base.fetcher(url);
  const args = {origem: 'https://calculadora-digital-extensao.onrender.com',
    versao: '2.8.16', fetcher};
  const r = await verificarPublicacao({...args, arquivosBinariosEsperados: {[caminho]: bytes}});
  assert.equal(r.verificacoes.materiais_publicados, true);
  await assert.rejects(() => verificarPublicacao({...args, arquivosBinariosEsperados: {
    [caminho]: Buffer.from([0x25, 0x50])}}), /PDF público diverge/);
  await assert.rejects(() => verificarPublicacao({...args, arquivosBinariosEsperados: {
    '/api/privado': bytes}}), /Lista pública de materiais inválida/);
});
