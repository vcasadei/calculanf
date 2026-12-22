import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { corpoIssue, curto, decidir, globMatch, lerDiferencas, portadosAlterados, tituloIssue, type PortedFile, type ResultadoRefresh } from './notify-owner.ts';

const NOVO = '1111111111111111111111111111111111111111';
const ANTIGO = '0d4b073da96db8d015e50736d1552bbc7623224e';
const portados = JSON.parse(readFileSync('scripts/ported-files.json', 'utf8')) as PortedFile[];

function resultado(r: Partial<ResultadoRefresh>): ResultadoRefresh {
  return { commit: NOVO, ultimoPublicado: ANTIGO, falhou: null, publicado: true, diferencas: [], portadosAlterados: [], urlExecucao: 'https://run/1', ...r };
}

describe('globMatch and ported files', () => {
  it('matches * within a folder and ** across folders', () => {
    expect(globMatch('src/a/*.java', 'src/a/X.java')).toBe(true);
    expect(globMatch('src/a/*.java', 'src/a/b/X.java')).toBe(false);
    expect(globMatch('src/**/*.java', 'src/a/b/X.java')).toBe(true);
  });

  it('keeps only the changed files that ported-files.json lists', () => {
    const alterados = [
      'src/main/java/br/gov/serpro/rtc/domain/repository/NcmRepository.java',
      'src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java',
      'README.md',
      'src/main/resources/db/migration/V0075__nova.sql',
    ];
    expect(portadosAlterados(alterados, portados)).toEqual(alterados.slice(0, 2));
  });
});

describe('lerDiferencas', () => {
  it('reads the fixtures and details printed by check-parity', () => {
    const saida = 'FALHA receita/a.json\n  body.x: "1" != "2"\nFALHA calculanf/b.json\n  status: 200 != 422\n551/553 respostas iguais às da API oficial.\n';
    expect(lerDiferencas(saida)).toEqual([
      { fixture: 'receita/a.json', detalhe: 'body.x: "1" != "2"' },
      { fixture: 'calculanf/b.json', detalhe: 'status: 200 != 422' },
    ]);
  });
});

describe('issue text', () => {
  it('scenario "Parity fails after an upstream update": fixtures, fields, changed files and the note that the site keeps the previous data', () => {
    const r = resultado({
      falhou: 'paridade',
      publicado: false,
      diferencas: [{ fixture: 'receita/a.json', detalhe: 'body.vCBS: "1.00" != "2.00"' }],
      portadosAlterados: ['src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java'],
    });
    expect(tituloIssue(r)).toBe(`Atualização da Receita ${curto(NOVO)}: falha em paridade`);
    const corpo = corpoIssue(r);
    expect(corpo).toContain(`commit \`${NOVO}\``);
    expect(corpo).toContain('**Nada foi publicado.**');
    expect(corpo).toContain(`O site continua com os dados da última release publicada (\`data-${ANTIGO}\`)`);
    expect(corpo).toContain('| `receita/a.json` | `body.vCBS: "1.00" != "2.00"` |');
    expect(corpo).toContain('- `src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java`');
    expect(corpo).toContain('### O que decidir');
    expect(corpo).toContain('https://run/1');
  });

  it('scenario "Data published but ported code changed upstream": lists the files and asks whether the port needs updating', () => {
    const r = resultado({ portadosAlterados: ['src/main/java/x/Y.java'] });
    expect(tituloIssue(r)).toContain('dados publicados, código portado mudou');
    const corpo = corpoIssue(r);
    expect(corpo).toContain(`a release \`data-${NOVO}\` foi publicada`);
    expect(corpo).toContain('- `src/main/java/x/Y.java`');
    expect(corpo).toContain('decida se o porte precisa ser atualizado');
  });

  it('caps the table of differences and escapes table separators', () => {
    const diferencas = Array.from({ length: 35 }, (_, i) => ({ fixture: `f${String(i)}.json`, detalhe: 'a | b' }));
    const corpo = corpoIssue(resultado({ falhou: 'paridade', publicado: false, diferencas }));
    expect(corpo).toContain('(35)');
    expect(corpo).toContain('E mais 5');
    expect(corpo).toContain('`a \\| b`');
  });

  it('explains a failure before parity and a first release with no previous data', () => {
    const corpo = corpoIssue(resultado({ falhou: 'referencias', publicado: false, ultimoPublicado: null }));
    expect(corpo).toContain('a geração do banco e das respostas oficiais falhou');
    expect(corpo).toContain('(nenhuma)');
    expect(corpo).toContain('falha passageira');
  });
});

describe('decidir', () => {
  it('opens one issue for a failure', () => {
    const acoes = decidir(resultado({ falhou: 'paridade', publicado: false }), []);
    expect(acoes).toEqual([{ tipo: 'abrir', titulo: expect.stringContaining(curto(NOVO)) as string, corpo: expect.any(String) as string }]);
  });

  it('scenario "Same problem on later runs": no new issue when one is open for the commit', () => {
    const abertas = [{ number: 40, title: `Atualização da Receita ${curto(NOVO)}: falha em paridade` }];
    expect(decidir(resultado({ falhou: 'paridade', publicado: false }), abertas)).toEqual([]);
  });

  it('opens nothing when the run published and no ported file changed', () => {
    expect(decidir(resultado({}), [])).toEqual([]);
  });

  it('scenario "Problem solved": a publication comments on and closes every open issue', () => {
    const abertas = [
      { number: 40, title: 'Atualização da Receita aaaaaaaaaaaa: falha em paridade' },
      { number: 41, title: `Atualização da Receita ${curto(NOVO)}: falha em referencias` },
    ];
    const acoes = decidir(resultado({}), abertas);
    expect(acoes.map((a) => (a.tipo === 'fechar' ? a.numero : 0))).toEqual([40, 41]);
    expect(acoes[0]).toMatchObject({ comentario: expect.stringContaining(`data-${NOVO}`) as string });
  });

  it('a publication with changed ported files opens its issue and closes the older ones', () => {
    const abertas = [{ number: 40, title: 'Atualização da Receita aaaaaaaaaaaa: falha em paridade' }];
    const acoes = decidir(resultado({ portadosAlterados: ['src/main/java/x/Y.java'] }), abertas);
    expect(acoes.map((a) => a.tipo)).toEqual(['abrir', 'fechar']);
  });
});
