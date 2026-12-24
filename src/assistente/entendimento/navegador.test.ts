import { describe, expect, it, vi } from 'vitest';
import type { Municipio } from './lugares.ts';
import { baixarMunicipios, dadosDoNavegador, perguntasDe, perguntasDosSimuladores, simuladorDaPagina, urlItens, urlPreenchida } from './navegador.ts';

const M: Municipio[] = [[3106200, 'Belo Horizonte', 'MG'], [4205407, 'Florianópolis', 'SC']];
const resposta = (corpo: unknown, ok = true): Response => ({ ok, status: ok ? 200 : 404, json: () => Promise.resolve(corpo) }) as Response;

describe('navegador', () => {
  it('knows the simulator of each page', () => {
    expect(simuladorDaPagina('/simulador-pme/')).toBe('pme');
    expect(simuladorDaPagina('/simulador-empresa')).toBe('empresa');
    expect(simuladorDaPagina('/comparativo/')).toBe('comparativo');
    expect(simuladorDaPagina('/guias/')).toBeNull();
  });

  it('gives each simulator its questions, with the municipalities of the list, once', () => {
    const de = perguntasDosSimuladores(M);
    const municipio = de('pme').find((p) => p.id === 'municipio');
    expect(municipio?.tipo === 'escolha' && typeof municipio.opcoes === 'function' ? municipio.opcoes({ uf: 'MG' }) : []).toEqual([{ valor: '3106200', rotulo: 'Belo Horizonte' }]);
    expect(de('pme')).toBe(de('pme'));
    expect(de('empresa').some((p) => p.id === 'lucro')).toBe(true);
    expect(de('comparativo').some((p) => p.id === 'valor')).toBe(true);
    expect(perguntasDosSimuladores(null)('pme').length).toBeGreaterThan(0);
  });

  it('reads the Simples limit in force, and fails loudly without one', () => {
    expect(dadosDoNavegador(null, null, '2026-12-24').limiteSimples.toString()).toBe('4800000');
    expect(() => dadosDoNavegador(null, null, '1900-01-01')).toThrow('Sem limite do Simples em 1900-01-01');
  });

  it('opens the simulator filled in, in assistant mode only while something is missing', () => {
    const perguntas = perguntasDe('pme');
    expect(urlPreenchida('pme', { perfil: 'tech', receita: '15.000,00' }, perguntas)).toMatch(/^\/simulador-pme\?modo=assistente#perfil=tech&receita=15\.000%2C00$/);
    expect(urlPreenchida('pme', {}, [])).toBe('/simulador-pme#');
    expect(urlItens('geladeira')).toBe('/calculadora-itens#busca=geladeira');
    expect(urlItens('')).toBe('/calculadora-itens');
  });

  it('downloads the municipality list once, and again after a failure', async () => {
    const falha = vi.fn((url: string) => Promise.resolve(url.endsWith('atual.json') ? resposta({ municipios: '/dados/x/municipios.json' }) : resposta(null, false)));
    await expect(baixarMunicipios(falha as unknown as typeof fetch)).rejects.toThrow('municipios.json: 404');
    const semCaminho = vi.fn(() => Promise.resolve(resposta({})));
    await expect(baixarMunicipios(semCaminho)).rejects.toThrow('atual.json sem municipios');
    const certa = vi.fn((url: string) => Promise.resolve(url.endsWith('atual.json') ? resposta({ municipios: '/dados/x/municipios.json' }) : resposta(M)));
    expect(await baixarMunicipios(certa as unknown as typeof fetch)).toEqual(M);
    expect(await baixarMunicipios(certa as unknown as typeof fetch)).toEqual(M);
    expect(certa).toHaveBeenCalledTimes(2);
  });

  it('understands a sentence, downloading the places only when the sentence may name one', async () => {
    vi.resetModules();
    const offline = await import('./navegador.ts');
    const semRede = vi.fn(() => Promise.reject(new Error('offline')));
    const r = await offline.entenderFrase('sou programador e faturo 15 mil por mês', {}, null, '2026-12-24', semRede);
    expect(r.tipo).toBe('recibo');
    expect(semRede).not.toHaveBeenCalled();
    // Without the list, places are left out and the rest still works.
    const semLugar = await offline.entenderFrase('sou programador em Floripa e faturo 15 mil por mês', {}, null, '2026-12-24', semRede);
    expect(semLugar.tipo === 'recibo' && semLugar.linhas.map((l) => l.id)).toEqual(['perfil', 'receita']);

    vi.resetModules();
    const online = await import('./navegador.ts');
    const rede = vi.fn((url: string) => Promise.resolve(url.endsWith('atual.json') ? resposta({ municipios: '/m.json' }) : resposta(M)));
    const comLugar = await online.entenderFrase('sou programador em Floripa e faturo 15 mil por mês', {}, null, '2026-12-24', rede as unknown as typeof fetch);
    expect(comLugar.tipo === 'recibo' && comLugar.linhas.find((l) => l.id === 'municipio')?.valor).toBe('4205407');
    expect(online.perguntasDe('pme').find((p) => p.id === 'municipio')).toBeDefined();
  });
});
