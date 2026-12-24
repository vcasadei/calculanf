import { describe, expect, it } from 'vitest';
import revisada from '../palavras.json' with { type: 'json' };
import type { ArquivoPalavras, Regime, Trecho } from './negocio.ts';
import { lerNegocio } from './negocio.ts';
import { tokenizar } from './texto.ts';

describe('naming both regimes', () => {
  it('compares Presumido and Real even with words between them', () => {
    const n = lerNegocio(tokenizar('no presumido pago menos ou no real?'), revisada);
    expect(n.comparaPresumidoReal).not.toBeNull();
    expect(n.regimeAtual).toBeNull();
    expect(lerNegocio(tokenizar('estou no real'), revisada).comparaPresumidoReal).toBeNull();
  });
});

const draft = revisada as ArquivoPalavras;

function check(frase: string, expected: {
  entrada?: string | null;
  origem?: string | Trecho | null;
  conflito?: string[];
  regimeAtual?: Regime | null;
  comparaPresumidoReal?: boolean | null;
  empresaNova?: boolean | string | null;
  clientes?: 'empresas' | 'consumidores' | null;
  primeiraPessoa?: boolean;
}) {
  const tokens = tokenizar(frase);
  const result = lerNegocio(tokens, draft);

  if (expected.entrada !== undefined) {
    if (expected.entrada === null) {
      expect(result.entrada).toBeNull();
    } else {
      expect(result.entrada?.id).toBe(expected.entrada);
    }
  }
  if (expected.origem !== undefined) {
    if (expected.origem === null) {
      expect(result.origem).toBeNull();
    } else if (typeof expected.origem === 'string') {
      expect(result.origem).not.toBeNull();
      if (result.origem !== null) {
        expect(frase.slice(result.origem.inicio, result.origem.fim)).toBe(expected.origem);
      }
    } else {
      expect(result.origem).not.toBeNull();
    }
  }
  if (expected.conflito !== undefined) {
    expect(result.conflito.map((e) => e.id)).toEqual(expected.conflito);
  }
  if (expected.regimeAtual !== undefined) {
    if (expected.regimeAtual === null) {
      expect(result.regimeAtual).toBeNull();
    } else {
      expect(result.regimeAtual?.valor).toBe(expected.regimeAtual);
    }
  }
  if (expected.comparaPresumidoReal !== undefined) {
    if (expected.comparaPresumidoReal === null) {
      expect(result.comparaPresumidoReal).toBeNull();
    } else {
      expect(result.comparaPresumidoReal).not.toBeNull();
    }
  }
  if (expected.empresaNova !== undefined) {
    if (expected.empresaNova === null) {
      expect(result.empresaNova).toBeNull();
    } else if (typeof expected.empresaNova === 'string') {
      expect(result.empresaNova).not.toBeNull();
      if (result.empresaNova !== null) {
        expect(frase.slice(result.empresaNova.inicio, result.empresaNova.fim)).toBe(expected.empresaNova);
      }
    } else {
      expect(result.empresaNova).not.toBeNull();
    }
  }
  if (expected.clientes !== undefined) {
    if (expected.clientes === null) {
      expect(result.clientes).toBeNull();
    } else {
      expect(result.clientes?.valor).toBe(expected.clientes);
    }
  }
  if (expected.primeiraPessoa !== undefined) {
    expect(result.primeiraPessoa).toBe(expected.primeiraPessoa);
  }
}

describe('lerNegocio - entry matching', () => {
  it('matches tech entry for "consultoria de desenvolvimento de software"', () => {
    check('Sou PJ numa consultoria de desenvolvimento de software', {
      entrada: 'tech',
      origem: 'consultoria de desenvolvimento de software',
      primeiraPessoa: true,
    });
  });

  it('chooses tech over outra-profissao for "engenheiro de software"', () => {
    check('sou engenheiro de software', {
      entrada: 'tech',
    });
  });

  it('chooses outra-profissao for "engenheiro civil"', () => {
    check('sou engenheiro civil', {
      entrada: 'outra-profissao',
    });
  });

  it('matches saude entry for "medica"', () => {
    check('Sou médica, atendo em consultório', {
      entrada: 'saude',
    });
  });

  it('returns null for unrecognized terms like "cavalos"', () => {
    check('crio cavalos de raça', {
      entrada: null,
      conflito: [],
    });
  });
});

describe('lerNegocio - regime comparison', () => {
  it('detects comparison for "Lucro Presumido ou Real"', () => {
    const tokens = tokenizar('é melhor ser Lucro Presumido ou Real?');
    const result = lerNegocio(tokens, draft);
    expect(result.comparaPresumidoReal).not.toBeNull();
    expect(result.regimeAtual).toBeNull();
  });

  it('detects comparison for "vale migrar para o Real"', () => {
    const tokens = tokenizar('vale migrar para o Real?');
    const result = lerNegocio(tokens, draft);
    expect(result.comparaPresumidoReal).not.toBeNull();
  });
});

describe('lerNegocio - current regime', () => {
  it('detects presumido regime for "Dentista no Lucro Presumido"', () => {
    check('Dentista no Lucro Presumido', {
      regimeAtual: 'presumido',
    });
  });

  it('detects simples regime when preceded by trigger word "pelo"', () => {
    check('pelo Simples', {
      regimeAtual: 'simples',
    });
  });

  it('detects simples as first token (no trigger word, so null)', () => {
    const tokens = tokenizar('simples e o melhor');
    const result = lerNegocio(tokens, draft);
    expect(result.regimeAtual).toBeNull();
  });

  it('does not detect simples when preceded by non-trigger word', () => {
    check('o que é o Simples?', {
      regimeAtual: null,
    });
  });

  it('detects MEI and alimentos together', () => {
    check('Sou MEI, vendo bolos', {
      regimeAtual: 'mei',
      entrada: 'alimentos',
    });
  });

  it('does not treat standalone "real" as regime', () => {
    check('um real a mais', {
      regimeAtual: null,
    });
  });
});

describe('lerNegocio - new company', () => {
  it('detects new company with MEI', () => {
    check('Quero abrir um MEI', {
      empresaNova: 'Quero abrir',
      regimeAtual: 'mei',
    });
  });
});

describe('lerNegocio - clients', () => {
  it('detects B2B clients', () => {
    check('só atendo empresas', {
      clientes: 'empresas',
    });
  });

  it('detects B2C clients', () => {
    check('vendo para consumidor final', {
      clientes: 'consumidores',
    });
  });
});

describe('lerNegocio - first person', () => {
  it('returns false for non-first-person sentences', () => {
    check('o que é fator R?', {
      primeiraPessoa: false,
    });
  });
});

describe('lerNegocio - conflicts', () => {
  it('reports conflict when two entries match with same token count', () => {
    const fakePalavras: ArquivoPalavras = {
      entradas: [
        { id: 'a', termos: ['um dois tres'], revisado: false },
        { id: 'b', termos: ['quatro cinco seis'], revisado: false },
      ],
      apelidos: [],
    };
    const tokens = tokenizar('um dois tres e quatro cinco seis');
    const result = lerNegocio(tokens, fakePalavras);
    expect(result.entrada?.id).toBe('a');
    expect(result.conflito.map((e) => e.id)).toEqual(['b']);
  });
});

describe('lerNegocio - real regime', () => {
  it('detects real regime for "estou no lucro real"', () => {
    check('estou no lucro real', {
      regimeAtual: 'real',
    });
  });
});

describe('lerNegocio - edge cases', () => {
  it('handles empty token list', () => {
    const result = lerNegocio([], draft);
    expect(result.entrada).toBeNull();
    expect(result.regimeAtual).toBeNull();
    expect(result.comparaPresumidoReal).toBeNull();
    expect(result.empresaNova).toBeNull();
    expect(result.clientes).toBeNull();
    expect(result.primeiraPessoa).toBe(false);
  });

  it('handles first person with no entry match', () => {
    check('tenho um cavalo', {
      entrada: null,
      conflito: [],
      primeiraPessoa: true,
    });
  });
});

describe('lerNegocio: whole words and the longest pattern', () => {
  const ler = (frase: string) => {
    const r = lerNegocio(tokenizar(frase), draft);
    return { r, trecho: (t: Trecho | null) => (t === null ? null : frase.slice(t.inicio, t.fim)) };
  };

  it('does not match a pattern inside a longer word', () => {
    const { r } = ler('vale o realizado no ano');
    expect(r.comparaPresumidoReal).toBeNull();
  });

  it('takes the longest comparison pattern', () => {
    const { r, trecho } = ler('lucro presumido ou lucro real, qual é melhor?');
    expect(trecho(r.comparaPresumidoReal)).toBe('lucro presumido ou lucro real');
    expect(r.regimeAtual).toBeNull();
  });

  it('does not list the chosen entry as its own conflict', () => {
    const { r } = ler('sou dentista e tenho um consultório');
    expect(r.entrada?.id).toBe('saude');
    expect(r.conflito).toEqual([]);
  });

  it('a longer term of another entry wins (arquitetura de software is tech)', () => {
    const { r, trecho } = ler('trabalho com arquitetura de software');
    expect(r.entrada?.id).toBe('tech');
    expect(trecho(r.origem)).toBe('arquitetura de software');
  });

  it('spans "Simples Nacional" and the Lucro Real regime', () => {
    const a = ler('estou no Simples Nacional');
    expect(a.r.regimeAtual?.valor).toBe('simples');
    expect(a.trecho(a.r.regimeAtual?.origem ?? null)).toBe('Simples Nacional');
    const b = ler('minha empresa está no Lucro Real');
    expect(b.r.regimeAtual?.valor).toBe('real');
    expect(b.trecho(b.r.regimeAtual?.origem ?? null)).toBe('Lucro Real');
  });

  it('the profession entries carry the profile and the profession', () => {
    const { r } = ler('sou advogada');
    expect(r.entrada).toMatchObject({ perfil: 'profissoes', profissao: 'advocacia', atividade: 'profissoes-intelectuais' });
  });
});
