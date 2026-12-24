import { describe, expect, it } from 'vitest';
import type { Municipio } from './lugares.ts';
import { ESTADOS, lerLugar, temCandidatoDeLugar } from './lugares.ts';
import { tokenizar } from './texto.ts';

const M: Municipio[] = [
  [3106200, 'Belo Horizonte', 'MG'], [4205407, 'Florianópolis', 'SC'], [5208707, 'Goiânia', 'GO'],
  [2927408, 'Salvador', 'BA'], [4106902, 'Curitiba', 'PR'], [2611606, 'Recife', 'PE'],
  [3550308, 'São Paulo', 'SP'], [3304557, 'Rio de Janeiro', 'RJ'], [5300108, 'Brasília', 'DF'],
  [2201507, 'Bom Jesus', 'PI'], [4302402, 'Bom Jesus', 'RS'], [2904407, "Barra d'Alcântara", 'PI'],
  [3170206, 'Uberlândia', 'MG'], [5002704, 'Campo Grande', 'MS'], [2504009, 'Campina Grande', 'PB'],
];
const A = [{ termo: 'bh', municipio: 3106200, revisado: true }, { termo: 'floripa', municipio: 4205407, revisado: true }];

describe('lerLugar - lowercase words', () => {
  it('a lowercase word after a bare "de" is no city, unless the "de" says where someone is', () => {
    const P: Municipio[] = [[3150505, 'Pimenta', 'MG'], [4106902, 'Curitiba', 'PR']];
    const ler = (f: string) => lerLugar(f, tokenizar(f), P, []);
    expect(ler('vendas de pimenta somaram 16500').municipio).toBeNull();
    expect(ler('sou de Pimenta').municipio?.codigo).toBe(3150505);
    expect(ler('moradora de curitiba').municipio?.codigo).toBe(4106902);
    expect(ler('vendo 20 mil em Junho').naoReconhecido).toBeNull();
  });

  it('a lowercase abbreviation said as a state', () => {
    expect(lerLugar('trabalho no interior de mg', tokenizar('trabalho no interior de mg'), M, A).uf?.sigla).toBe('MG');
    expect(lerLugar('fica no estado de sp', tokenizar('fica no estado de sp'), M, A).uf?.sigla).toBe('SP');
    expect(lerLugar('trabalho em ti de sp', tokenizar('trabalho em ti de sp'), M, A).uf).toBeNull();
  });
});

describe('ESTADOS', () => {
  it('has 27 states', () => {
    expect(ESTADOS.length).toBe(27);
  });
});

describe('lerLugar - city name after cue', () => {
  it('medica em Belo Horizonte → municipio 3106200, uf MG', () => {
    const r = lerLugar('medica em Belo Horizonte', tokenizar('medica em Belo Horizonte'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) {
      expect(r.municipio.codigo).toBe(3106200);
      expect(r.municipio.uf).toBe('MG');
      expect('medica em Belo Horizonte'.slice(r.municipio.origem.inicio, r.municipio.origem.fim)).toBe('Belo Horizonte');
    }
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('MG');
  });

  it('loja em Curitiba → 4106902', () => {
    const r = lerLugar('loja em Curitiba', tokenizar('loja em Curitiba'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(4106902);
  });

  it('construtora em Recife que fatura → 2611606', () => {
    const r = lerLugar('construtora em Recife que fatura', tokenizar('construtora em Recife que fatura'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(2611606);
  });

  it('distribuidora em Goiania (sem acento) → 5208707', () => {
    const r = lerLugar('distribuidora em Goiania', tokenizar('distribuidora em Goiania'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(5208707);
  });

  it('em Campo Grande → 5002704 (not Campina Grande)', () => {
    const r = lerLugar('em Campo Grande', tokenizar('em Campo Grande'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(5002704);
  });

  it("Barra d'Alcântara com apóstrofo → 2904407", () => {
    const r = lerLugar("sediada em Barra d'Alcântara", tokenizar("sediada em Barra d'Alcântara"), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(2904407);
  });

  it('usando cue de → distribuidora de Salvador', () => {
    const r = lerLugar('distribuidora de Salvador', tokenizar('distribuidora de Salvador'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(2927408);
  });
});

describe('lerLugar - nickname', () => {
  it('moro em Floripa → municipio 4205407, uf SC', () => {
    const r = lerLugar('moro em Floripa', tokenizar('moro em Floripa'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) {
      expect(r.municipio.codigo).toBe(4205407);
      expect(r.municipio.uf).toBe('SC');
    }
  });

  it('atendo em BH → 3106200', () => {
    const r = lerLugar('atendo em BH', tokenizar('atendo em BH'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(3106200);
  });

  it('BH so atendo empresas → apelido em qualquer lugar', () => {
    const r = lerLugar('BH so atendo empresas', tokenizar('BH so atendo empresas'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(3106200);
  });
});

describe('lerLugar - state abbreviation', () => {
  it('empresa em SP → uf SP, municipio null', () => {
    const r = lerLugar('empresa em SP', tokenizar('empresa em SP'), M, A);
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('SP');
    expect(r.municipio).toBeNull();
  });

  it('empresa em sp → uf null (lowercase)', () => {
    const r = lerLugar('empresa em sp', tokenizar('empresa em sp'), M, A);
    expect(r.uf).toBeNull();
  });
});

describe('lerLugar - state name', () => {
  it('em Minas Gerais → uf MG', () => {
    const r = lerLugar('em Minas Gerais', tokenizar('em Minas Gerais'), M, A);
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('MG');
  });

  it('em Mato Grosso do Sul → uf MS (not MT)', () => {
    const r = lerLugar('em Mato Grosso do Sul', tokenizar('em Mato Grosso do Sul'), M, A);
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('MS');
  });

  it('fica em São Paulo → uf SP, municipio null (state name also city name)', () => {
    const r = lerLugar('fica em São Paulo', tokenizar('fica em São Paulo'), M, A);
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('SP');
    expect(r.municipio).toBeNull();
  });

  it('cidade de Rio de Janeiro → uf RJ (state name also city name)', () => {
    const r = lerLugar('cidade de Rio de Janeiro', tokenizar('cidade de Rio de Janeiro'), M, A);
    expect(r.uf).not.toBeNull();
    if (r.uf) expect(r.uf.sigla).toBe('RJ');
    expect(r.municipio).toBeNull();
  });
});

describe('lerLugar - homonym', () => {
  it('em Bom Jesus → homonimo com 2 opcoes, municipio null', () => {
    const r = lerLugar('em Bom Jesus', tokenizar('em Bom Jesus'), M, A);
    expect(r.homonimo).not.toBeNull();
    if (r.homonimo) {
      expect(r.homonimo.opcoes.length).toBe(2);
    }
    expect(r.municipio).toBeNull();
  });

  it('em Bom Jesus, RS → municipio 4302402', () => {
    const r = lerLugar('em Bom Jesus, RS', tokenizar('em Bom Jesus, RS'), M, A);
    expect(r.municipio).not.toBeNull();
    if (r.municipio) expect(r.municipio.codigo).toBe(4302402);
  });

  it('em Bom Jesus, SC → homonimo (UF não bate com nenhuma opcao)', () => {
    const r = lerLugar('em Bom Jesus, SC', tokenizar('em Bom Jesus, SC'), M, A);
    expect(r.homonimo).not.toBeNull();
    if (r.homonimo) expect(r.homonimo.opcoes.length).toBe(2);
    expect(r.municipio).toBeNull();
  });
});

describe('lerLugar - naoReconhecido', () => {
  it('moro em Xique Xique → naoReconhecido Xique', () => {
    const r = lerLugar('moro em Xique Xique', tokenizar('moro em Xique Xique'), M, A);
    expect(r.naoReconhecido).not.toBeNull();
    if (r.naoReconhecido) expect(r.naoReconhecido.texto).toBe('Xique');
  });

  it('atendo em consultorio → tudo null (lowercase)', () => {
    const r = lerLugar('atendo em consultório', tokenizar('atendo em consultório'), M, A);
    expect(r.municipio).toBeNull();
    expect(r.uf).toBeNull();
    expect(r.naoReconhecido).toBeNull();
  });

  it('em Simples → naoReconhecido null (excluded word)', () => {
    const r = lerLugar('em Simples', tokenizar('em Simples'), M, A);
    expect(r.naoReconhecido).toBeNull();
  });

  it('cidade de X → naoReconhecido null (cue not in naoReconhecidoCues)', () => {
    const r = lerLugar('cidade de X', tokenizar('cidade de X'), M, A);
    expect(r.naoReconhecido).toBeNull();
  });

  it('moro em → naoReconhecido null (no token after cue)', () => {
    const r = lerLugar('moro em', tokenizar('moro em'), M, A);
    expect(r.naoReconhecido).toBeNull();
  });
});

describe('lerLugar - no place cues', () => {
  it('sou do Simples → tudo null', () => {
    const r = lerLugar('sou do Simples', tokenizar('sou do Simples'), M, A);
    expect(r.municipio).toBeNull();
    expect(r.uf).toBeNull();
    expect(r.naoReconhecido).toBeNull();
  });

  it('vendo peças de carro → tudo null', () => {
    const r = lerLugar('vendo peças de carro', tokenizar('vendo peças de carro'), M, A);
    expect(r.municipio).toBeNull();
    expect(r.uf).toBeNull();
  });

  it('se eu faturar 20 mil → uf null', () => {
    const r = lerLugar('se eu faturar 20 mil', tokenizar('se eu faturar 20 mil'), M, A);
    expect(r.uf).toBeNull();
  });

  it('tokens vazios → tudo null', () => {
    const r = lerLugar('', [], M, A);
    expect(r.municipio).toBeNull();
    expect(r.uf).toBeNull();
    expect(r.naoReconhecido).toBeNull();
  });
});

describe('temCandidatoDeLugar', () => {
  it('faturo 20 mil por mês → false', () => {
    expect(temCandidatoDeLugar('faturo 20 mil por mês', tokenizar('faturo 20 mil por mês'))).toBe(false);
  });

  it('loja em Curitiba → true', () => {
    expect(temCandidatoDeLugar('loja em Curitiba', tokenizar('loja em Curitiba'))).toBe(true);
  });

  it('empresa em SP → true', () => {
    expect(temCandidatoDeLugar('empresa em SP', tokenizar('empresa em SP'))).toBe(true);
  });

  it('sem pista de lugar → false', () => {
    expect(temCandidatoDeLugar('tenho uma empresa', tokenizar('tenho uma empresa'))).toBe(false);
  });
});

describe('lerLugar: names as people write them', () => {
  const ler = (frase: string, lista: Municipio[] = M) => lerLugar(frase, tokenizar(frase), lista, A);

  it('matches a name written without its apostrophe or hyphen', () => {
    const lista: Municipio[] = [...M, [4317103, "Sant'Ana do Livramento", 'RS'], [3515152, 'Embu-Guaçu', 'SP']];
    expect(ler('em Santana do Livramento', lista).municipio?.codigo).toBe(4317103);
    expect(ler('em Embu Guaçu', lista).municipio?.codigo).toBe(3515152);
    expect(ler('em Embu-Guaçu', lista).municipio?.codigo).toBe(3515152);
  });

  it('a recognized city is not reported as unrecognized', () => {
    const l = ler('médica em Belo Horizonte');
    expect(l.municipio?.codigo).toBe(3106200);
    expect(l.naoReconhecido).toBeNull();
  });

  it('the city must come right after the cue', () => {
    expect(ler('em 2027 a loja Curitiba').municipio).toBeNull();
    expect(ler('em 2027 vendo em Curitiba').municipio?.codigo).toBe(4106902);
  });

  it('a state abbreviation picks the homonym of that state, whatever the order', () => {
    expect(ler('RS, em Bom Jesus').municipio?.codigo).toBe(4302402);
    expect(ler('em Bom Jesus, SC').homonimo?.opcoes).toHaveLength(2);
  });

  it('keeps the state of the sentence when the only city is in another state', () => {
    const l = ler('em Curitiba, SC');
    expect(l.municipio?.uf).toBe('PR');
    expect(l.uf?.sigla).toBe('SC');
  });

  it('reuses the index for the same list', () => {
    const lista: Municipio[] = [[1, 'Alfa', 'AC']];
    expect(ler('em Alfa', lista).municipio?.codigo).toBe(1);
    expect(ler('em Alfa', lista).municipio?.codigo).toBe(1);
  });
});
