<h1 align="center">
  <a href="https://calculanf.com.br">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/banner-escuro.png">
      <img src="docs/imagens/banner-claro.png" alt="CalculaNF: a reforma tributária, em reais, para quem não é especialista" width="100%">
    </picture>
  </a>
</h1>

[![Site](https://img.shields.io/website?url=https%3A%2F%2Fcalculanf.com.br&label=site&up_message=no%20ar&down_message=fora%20do%20ar)](https://calculanf.com.br)
[![Deploy](https://img.shields.io/endpoint?url=https%3A%2F%2Fcalculanf.com.br%2Fbadges%2Fversao.json)](https://github.com/vcasadei/calculanf/deployments/github-pages)
[![CI](https://github.com/vcasadei/calculanf/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vcasadei/calculanf/actions/workflows/ci.yml)
[![Cobertura](https://img.shields.io/endpoint?url=https%3A%2F%2Fcalculanf.com.br%2Fbadges%2Fcobertura.json)](https://github.com/vcasadei/calculanf/actions/workflows/ci.yml)
[![Paridade com a Receita](https://img.shields.io/endpoint?url=https%3A%2F%2Fcalculanf.com.br%2Fbadges%2Fparidade.json)](docs/motor-de-calculo.md)
[![Lighthouse](https://github.com/vcasadei/calculanf/actions/workflows/lighthouse.yml/badge.svg?branch=main)](https://github.com/vcasadei/calculanf/actions/workflows/lighthouse.yml)
[![Cabeçalhos de segurança](https://github.com/vcasadei/calculanf/actions/workflows/headers.yml/badge.svg)](docs/seguranca.md)

![Cookies: nenhum](https://img.shields.io/badge/cookies-nenhum-brightgreen)
![Dados pessoais: nenhum](https://img.shields.io/badge/dados%20pessoais-nenhum-brightgreen)
[![Licença: Apache 2.0](https://img.shields.io/badge/licen%C3%A7a-Apache%202.0-blue)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Astro](https://img.shields.io/badge/Astro-BC52EE?logo=astro&logoColor=white)
![Preact](https://img.shields.io/badge/Preact-673AB8?logo=preact&logoColor=white)
![SQLite no navegador](https://img.shields.io/badge/sql.js-WebAssembly-654FF0?logo=webassembly&logoColor=white)
![Node 26](https://img.shields.io/badge/Node-26-5FA04E?logo=nodedotjs&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?logo=cloudflare&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?logo=githubpages&logoColor=white)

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
| [Assistente e Continha](https://calculanf.com.br/assistente/) | Por onde começo? O que é fator R? "Sou programador e faturo 15 mil por mês" | [docs/assistente.md](docs/assistente.md) e [24 cenários com imagens](docs/assistente-cenarios.md) |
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
| [Cenários da Continha](docs/assistente-cenarios.md) | 24 frases de exemplo, o recibo de cada uma e o formulário que ela preenche |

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

## Como contribuir

Contribuições são bem-vindas. Antes de começar algo grande, abra uma
[issue](https://github.com/vcasadei/calculanf/issues) para combinar o caminho.

| Quero... | Como |
| --- | --- |
| Avisar de um erro de cálculo | Botão "Encontrou um problema?" no site, ou uma issue com a página, o que você digitou e o que esperava |
| Sugerir uma ferramenta ou um texto | Issue, ou o formulário de sugestão na [página de contato](https://calculanf.com.br/contato/) |
| Corrigir algo no código ou nos textos | Fork, branch e pull request, seguindo as regras abaixo |

| Regra | Por quê |
| --- | --- |
| Toda regra de negócio tem fonte legal (lei, artigo, link) | O site mostra a base legal de cada valor. Na dúvida sobre uma regra, pergunte na issue em vez de supor |
| Nada de coletar dados pessoais nem mandar o que a pessoa digita para fora do navegador | É a promessa do site |
| Testes e documentação junto com o código | O CI exige 90% de cobertura de linhas e ramos e a paridade com a API oficial |
| Nenhuma dependência nova sem combinar antes | O site é leve e só usa serviços gratuitos |
| Commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em inglês | Histórico legível |
| Textos do site e de `docs/` em português do Brasil; specs em `openspec/` em inglês | Padrão do projeto |
| Visual na direção "Caderneta & Recibo" | Veja [docs/brand/](docs/brand/README.md) |

Antes de abrir o PR, rode `npm run typecheck`, `npm run lint` e `npm run test:coverage`. Se
mexeu em tela, rode também `npm run build` e `npm run test:e2e`. O CI roda tudo de novo, mais a
paridade com a API oficial da Receita, a acessibilidade (axe) e o Lighthouse. O merge só
acontece com tudo verde.

Mudanças maiores seguem o OpenSpec: proposta, specs, design e tarefas em
`openspec/changes/<nome>/`, revisados pelo dono antes do código.

## Encontrou um erro?

Use o botão "Encontrou um problema?" no site: ele abre uma issue pública sem dados pessoais.
Também dá para abrir uma [issue](https://github.com/vcasadei/calculanf/issues) direto ou
escrever pela [página de contato](https://calculanf.com.br/contato/).

## Aviso

## Licença

O código, os textos e as imagens do CalculaNF estão sob a [Apache License 2.0](LICENSE).
Você pode usar, copiar, modificar e redistribuir, inclusive para fins comerciais, desde que:

| Obrigação | Como cumprir |
| --- | --- |
| Atribuir a autoria | Manter o aviso de copyright e o arquivo [NOTICE](NOTICE), e dar crédito a "CalculaNF, por Vitor Casadei" com link para <https://calculanf.com.br> ou para este repositório |
| Manter a licença | Incluir uma cópia do [LICENSE](LICENSE) em qualquer redistribuição |
| Indicar mudanças | Marcar nos arquivos alterados que eles foram modificados |
| Não usar a marca | A licença não dá direito ao nome nem à marca CalculaNF: um fork precisa de outro nome |

As regras e tabelas de cálculo vêm da calculadora oficial da Receita Federal (licença MIT). As
licenças de terceiros estão em [LICENSES/](LICENSES/) e na página
[Licenças](https://calculanf.com.br/licencas/).

Conteúdo educativo: não substitui a orientação de um contador ou advogado.
