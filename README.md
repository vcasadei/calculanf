# CalculaNF

Calculadora da reforma tributária para quem não é especialista. O site está no ar em
<https://calculanf.com.br>.

O CalculaNF usa as mesmas regras e tabelas da
[calculadora oficial da Receita Federal](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular)
para a CBS, o IBS e o Imposto Seletivo. A conta roda no navegador de quem usa: nada do que a
pessoa digita sai do computador dela.

![Página inicial do CalculaNF](docs/imagens/inicio.jpg)

## O que dá para fazer

| Ferramenta | Pergunta que responde | Como funciona |
| --- | --- | --- |
| [Comparativo antes e depois](https://calculanf.com.br/comparativo/) | Quanto muda o imposto da minha empresa de 2026 a 2033? | [docs/comparativo.md](docs/comparativo.md) |
| [Simulador PME](https://calculanf.com.br/simulador-pme/) | MEI, Simples ou regime regular: o que custa menos para mim e para a empresa? | [docs/simulador-pme.md](docs/simulador-pme.md) |
| [Simulador de empresas](https://calculanf.com.br/simulador-empresa/) | Lucro Presumido ou Lucro Real? | [docs/simulador-empresa.md](docs/simulador-empresa.md) |
| [Itens da nota](https://calculanf.com.br/calculadora-itens/) | Quanto de CBS, IBS e IS tem em cada item de uma nota? | [docs/calculadora-itens.md](docs/calculadora-itens.md) |
| [Assistente e Continha](https://calculanf.com.br/assistente/) | Por onde começo? O que é fator R? | [docs/assistente.md](docs/assistente.md) |
| [Guias](https://calculanf.com.br/guias/) e [glossário](https://calculanf.com.br/glossario/) | O que é CBS, IBS, Imposto Seletivo? | Textos do site |

| Comparativo | Simulador PME |
| --- | --- |
| ![Resultado do comparativo](docs/imagens/comparativo-resultado.jpg) | ![Resultado do simulador PME](docs/imagens/simulador-pme.jpg) |
| **Simulador de empresas** | **Itens da nota** |
| ![Lucro Presumido e Lucro Real lado a lado](docs/imagens/simulador-empresa.jpg) | ![Tabela de tributos por item](docs/imagens/calculadora-itens-resultado.jpg) |

No celular, com o tema escuro:

| Início | Comparativo |
| --- | --- |
| <img src="docs/imagens/celular-inicio-escuro.jpg" alt="Página inicial no celular, tema escuro" width="300"> | <img src="docs/imagens/celular-comparativo-escuro.jpg" alt="Resultado do comparativo no celular, tema escuro" width="300"> |

## Princípios

| Princípio | Na prática |
| --- | --- |
| Os valores não saem do navegador | Não há servidor de cálculo. O motor (sql.js e bigdecimal.js) e o banco oficial rodam na página |
| Sem dados pessoais | Sem cadastro e sem cookies. A medição de uso é anônima e agregada ([docs/medicao.md](docs/medicao.md)) |
| Tudo com fonte | Cada resultado mostra o cálculo, a base legal e o aviso "conteúdo educativo" |
| Igual à calculadora oficial | 553 de 553 respostas iguais às da API oficial, conferidas a cada mudança no CI ([docs/motor-de-calculo.md](docs/motor-de-calculo.md)) |
| Não inventa números | Valor que a lei ainda não fixou repete o atual, com aviso, e pode ser editado |
| Só serviços gratuitos | GitHub Pages atrás do Cloudflare, um Worker para os formulários |

## Documentação

### Para entender o cálculo

| Documento | Assunto |
| --- | --- |
| [Motor de cálculo](docs/motor-de-calculo.md) | Como o motor oficial em Java foi portado para TypeScript e como a paridade é conferida |
| [Dados oficiais](docs/dados-oficiais.md) | O banco da Receita: de onde vem, versões, como baixar |
| [Comparativo](docs/comparativo.md) | Impostos de hoje, transição de 2026 a 2033, Simples Nacional, crédito do cliente |
| [Dados do comparativo](docs/dados-comparativo.md) | Alíquotas e tabelas legais usadas, com as fontes ([transição](docs/dados-comparativo/transicao.md), [ICMS](docs/dados-comparativo/icms.md), [PIS/Cofins e ISS](docs/dados-comparativo/pis-cofins-iss.md), [Simples](docs/dados-comparativo/simples.md)) |
| [Simulador PME](docs/simulador-pme.md) | Opções comparadas, fórmulas, pró-labore ideal, consulta de CNPJ |
| [Dados do PME](docs/dados-pme.md) | IRPF, IRPJ, INSS e MEI, com as fontes ([CNPJ e MEI](docs/dados-pme/cnpj-mei.md), [IRPF](docs/dados-pme/irpf.md), [IRPJ e INSS](docs/dados-pme/irpj-inss.md)) |
| [Simulador de empresas](docs/simulador-empresa.md) | Lucro Presumido e Lucro Real, créditos por fornecedor, margem de equilíbrio |
| [Dados do simulador de empresas](docs/dados-empresa.md) | Limites e alíquotas do Presumido e do Real, com as fontes |
| [Itens da nota](docs/calculadora-itens.md) | Listas oficiais de códigos, memória de cálculo, arquivos e link |
| [Assistente e Continha](docs/assistente.md) | Regras das respostas, base revisada, como aprovar rascunhos |

### Para manter o site

| Documento | Assunto |
| --- | --- |
| [Próximos passos](docs/proximos-passos.md) | Estado atual e o que falta |
| [Roadmap](docs/roadmap.md) | O plano completo |
| [Segurança](docs/seguranca.md) | Cabeçalhos, CSP, proteção da `main`, segredos |
| [Medição de uso](docs/medicao.md) | Eventos anônimos e o que nunca é medido |
| [Identidade visual](docs/brand/README.md) | Direção "Caderneta & Recibo", cores, fontes e o [guia da marca](docs/brand/guia.md) |
| [Instruções para agentes de código](AGENTS.md) | Regras do repositório, ambiente, armadilhas conhecidas |

### Histórico e decisões

| Documento | Assunto |
| --- | --- |
| [Revisão das specs](docs/revisao-specs.md) | Revisão de 22/12/2026 |
| [Nome e domínio](docs/identidade-nomes.md) | Opções avaliadas |
| [Monetização](docs/monetizacao.md) | Estratégia, sem coleta de dados |
| [Guia do comparativo para o agente](docs/guia-opencode-comparativo.md) e [guia da noite de 22/12](docs/guia-opencode-noite.md) | Roteiros usados em sessões anteriores |

As especificações ficam em [`openspec/`](openspec/): cada mudança tem proposta, specs, design e
tarefas, em inglês.

## Desenvolvimento

Requer Node 26. O banco oficial não fica no git; veja [docs/dados-oficiais.md](docs/dados-oficiais.md).

```bash
npm install
npm run data:build      # clona a calculadora oficial e gera data/calculadora.db
npm run dev             # site em http://localhost:4321
```

| Comando | O que faz |
| --- | --- |
| `npm run typecheck` | Confere os tipos |
| `npm run lint` | ESLint |
| `npm run test:coverage` | Testes unitários, com mínimo de 90% de linhas e ramos em `src/engine` e `src/data` |
| `npm run build` | Gera o site em `dist/` |
| `npm run test:e2e` | Testes no navegador (Playwright), depois do build e de `node scripts/dados-no-site.ts` |

Todo trabalho vai numa branch com PR, e o merge só acontece com o CI verde. As regras completas
estão em [AGENTS.md](AGENTS.md).

## Encontrou um erro?

Use o botão "Encontrou um problema?" no site: ele abre uma issue pública sem dados pessoais.
Também dá para abrir uma [issue](https://github.com/vcasadei/calculanf/issues) direto ou
escrever pela [página de contato](https://calculanf.com.br/contato/).

## Aviso

Conteúdo educativo: não substitui a orientação de um contador ou advogado. As licenças de
terceiros estão em [LICENSES/](LICENSES/) e na página
[Licenças](https://calculanf.com.br/licencas/).
