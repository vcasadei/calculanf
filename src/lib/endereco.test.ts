import { describe, expect, it } from 'vitest';
import { guardarRespostas, lerRespostas, linkDaSimulacao, type Janela } from './endereco.ts';

/** A window whose `replaceState` changes the address as the browser does. */
function janela(endereco: string, state: unknown = null): Janela & { location: URL } {
  const j = {
    location: new URL(endereco, 'https://calculanf.com.br'),
    history: {
      state,
      replaceState(novo: unknown, _titulo: string, url?: string | URL | null): void {
        j.history.state = novo;
        j.location = new URL(url ?? '', j.location);
      },
    },
  };
  return j;
}

describe('answers out of the address', () => {
  it('moves the answers of a share link to the history entry and cleans the address', () => {
    const j = janela('/simulador-pme/?modo=assistente#perfil=tech&receita=20.000%2C00');
    expect(lerRespostas(j)).toBe('perfil=tech&receita=20.000%2C00');
    expect(j.location.href).toBe('https://calculanf.com.br/simulador-pme/?modo=assistente');
    expect(lerRespostas(j), 'a second reading finds the same answers').toBe('perfil=tech&receita=20.000%2C00');
  });

  it('restores the answers after a reload, from the history entry', () => {
    expect(lerRespostas(janela('/simulador-pme/', { respostas: 'perfil=tech' }))).toBe('perfil=tech');
  });

  it('prefers the answers of a new link to the ones kept', () => {
    expect(lerRespostas(janela('/simulador-pme/#perfil=mei', { respostas: 'perfil=tech' }))).toBe('perfil=mei');
  });

  it('leaves an in-page anchor alone', () => {
    const j = janela('/simulador-pme/#conteudo');
    expect(lerRespostas(j)).toBe('');
    guardarRespostas('perfil=tech', j);
    expect(j.location.hash).toBe('#conteudo');
    expect(linkDaSimulacao(j)).toBe('https://calculanf.com.br/simulador-pme/#perfil=tech');
  });

  it('never writes the answers to the address, and keeps the rest of the state', () => {
    const j = janela('/comparativo/', { outro: 1 });
    guardarRespostas('valor=10.000%2C00', j);
    expect(j.location.href).toBe('https://calculanf.com.br/comparativo/');
    expect(j.history.state).toEqual({ outro: 1, respostas: 'valor=10.000%2C00' });
  });

  it('ignores a state that is not ours', () => {
    expect(lerRespostas(janela('/comparativo/', { respostas: 3 }))).toBe('');
    expect(lerRespostas(janela('/comparativo/', 'texto'))).toBe('');
  });

  it('builds the link with the answers, or the plain address without them', () => {
    const j = janela('/comparativo/');
    expect(linkDaSimulacao(j)).toBe('https://calculanf.com.br/comparativo/');
    guardarRespostas('uf=SP', j);
    expect(linkDaSimulacao(j)).toBe('https://calculanf.com.br/comparativo/#uf=SP');
  });
});
