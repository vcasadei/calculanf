# Próximos passos

Estado em 26/12/2026. Atualize este arquivo ao fim de cada sessão de trabalho.

## Onde está o trabalho

| Item | Estado |
| --- | --- |
| Site | No ar em <https://calculanf.com.br> (GitHub Pages atrás do Cloudflare), publicado pelo job `pages` do CI |
| Branch | Trabalhe em branch com PR; o merge só acontece com o CI verde |
| CI | Jobs `check`, `references` (API oficial), `parity` (suíte completa + cobertura) e `pages` (só na `main`, depois dos outros) |
| Paridade | 553/553 respostas iguais às da API oficial |
| Dados | Release `data-0d4b073da96db8d015e50736d1552bbc7623224e`; upstream sem commit novo desde então |
| Formulários | Worker `calculanf-forms` em `/api/forms`: Turnstile, limite de 10 envios por hora por e-mail (KV `calculanf-forms-limites`) e envio pelo binding `send_email` |
| Calculadoras | `/comparativo`, `/simulador-pme`, `/simulador-empresa` e `/calculadora-itens` no ar |
| Assistente | Continha flutuando em todas as páginas (PR #112). Base `assistente-2026.12.3` com 111 respostas revisadas (PR #121); 1 rascunho guardado (`sebrae-faq--aliquota-ibs-cbs`, estimativa de 26% a 28% superada pela alíquota fixada pelo Senado) |

## 26/12/2026: anúncios (`add-monetization`)

| Item | Estado |
| --- | --- |
| Decisões do dono | No máximo 2 anúncios por página, nunca cobrindo conteúdo; AdSense também nas calculadoras |
| Specs e proposal | Ajustadas às decisões: saiu o banner fixo no celular |
| Design | Aprovado pelo dono em 26/12/2026 e mudado no mesmo dia: anúncios personalizados para todos, sem opção de recusar; na Europa, o aviso do Google; página de doações `/apoie` |
| Tasks | Aprovadas pelo dono em 26/12/2026; issues #168 a #176 (fora do quadro: o token do ambiente não tem acesso a projetos) |
| Grupo 1 (#168) | Na `main` (PR #177): as respostas saem do endereço das calculadoras. CI completo verde (367 testes de navegador) |
| Grupo 2 (#169) | Espaços prontos, desligados no site ([`anuncios.md`](anuncios.md)). CI completo verde (419 testes de navegador) |
| Grupo 3 (#170) | Worker `calculanf-paginas` pronto, sem rotas (não recebe tráfego) |
| Grupo 4 (#171) | Textos de privacidade, cookies e termos aprovados pelo dono em 26/12/2026, com legítimo interesse como base legal. Aparecem quando os anúncios forem ligados |
| Grupo 5 (#172) | Páginas dos guias prontas ([`guias.md`](guias.md)): campos obrigatórios, fontes, números calculados pelo motor oficial e link para o simulador |
| Grupo 6 (#173) | Dez guias aprovados pelo dono e publicados em 26/12/2026 (PR #184) |
| Doações | `/apoie` na `main` (PR #181). No ar, com o Pix testado pelo dono |
| AdSense | Conta criada; editor `pub-6668472485599713` em `ads.txt` e na página. Ainda sem pedido de análise |
| Próximo passo | O dono pede a análise ao AdSense (7.3) e publica a mensagem europeia (7.4). Depois, grupo 8: três blocos de anúncio responsivos |
| Simulador PME | Corrigido: avisa que o prazo de CBS e IBS por fora para o 1º semestre de 2027 terminou em 30/10/2026, e tem o perfil de restaurante com a redução de 40% ([`simulador-pme.md`](simulador-pme.md)) |
| Ainda falta | O comparativo e o Simulador Empresa não têm a opção de restaurante |

## 24/12/2026: perguntas obrigatórias no modo "uma pergunta por vez"

| Item | Estado |
| --- | --- |
| Problema | Depois da Continha preencher, o simulador abria em "uma pergunta por vez" e "Próxima" pulava perguntas obrigatórias vazias; no fim, "Faltam 4 respostas" sem dizer quais |
| Correção | Cada pergunta mostra "obrigatória" ou "opcional"; "Próxima" fica desativado enquanto a pergunta obrigatória está vazia ou inválida; a lista das que faltam traz o nome de cada uma e leva até ela |
| Testes | `src/lib/simulador.test.ts` (`obrigatoria`) e `e2e/continha-recibo.spec.ts` (frase de desenvolvedor PJ → PME guiado) |

## 24/12/2026: corpus da Continha (grupo 7 de `add-assistant-form-filling`)

| Item | Estado |
| --- | --- |
| Corpus | `src/assistente/entendimento/corpus.json`: 437 frases (382 do rascunho do Qwen local revisadas linha a linha, 12 descartadas por descreverem o teste em vez de falar como gente; 55 escritas à mão para cobrir etiquetas e resultados que faltavam). Etiquetas refeitas a partir da frase e do resultado, porque as do rascunho vinham erradas |
| Testes | `corpus.test.ts`: uma frase por teste, cobertura das etiquetas e dos resultados, orçamento de 20 ms |
| Regras ajustadas (leitura, não negócio) | Produto depois de "quanto de imposto tem no/na", "quanto incide", "imposto na venda de" (até duas palavras; nunca regime ou "empresa"); período em "este mês", "no primeiro mês", "ano passado", "em maio", "nos 12 meses"; gatilhos "fat", "faturou", "vendi", "vendeu", "vendendo"; os dois regimes na mesma frase contam como "Presumido ou Real"; valor sem gatilho só herda a medida dita antes dele ("ganho 22k, pró-labore 8k" pergunta o que é 22k); "de" solto + palavra minúscula não é cidade ("vendas de pimenta"); mês não é lugar; sigla minúscula depois de "estado de"/"interior de"; a pergunta de homônimo usa o nome oficial ("Qual Bom Jesus?") |
| Para o dono conferir | "sou MEI, como vai ficar em 2027?" dá "Não entendi" (o comparativo não tem MEI); "compro 80 mil por mês, como fica em 2033?" também, porque compras só aparece depois da atividade. São regras de negócio: ficaram como estão |

## 24/12/2026: cenários da Continha (grupo 8 de `add-assistant-form-filling`)

| Item | Estado |
| --- | --- |
| Lista | `e2e/cenarios-continha.ts`: os 24 cenários da spec (frase, página de partida, perguntas da Continha, linhas do recibo, o que o simulador recebe) |
| Teste | `e2e/cenarios-continha.spec.ts`: digita, responde às perguntas, confere o recibo linha a linha, preenche e confere a URL do simulador. 48 passam (computador e celular) |
| Imagens | `CAPTURAR=1 npx playwright test e2e/cenarios-continha.spec.ts --project=desktop` grava `docs/imagens/cenarios/NN.jpg` (JPEG 80, recibo ao lado do formulário) |
| Página | `node scripts/cenarios-doc.ts` escreve `docs/assistente-cenarios.md`; `scripts/lib/cenarios-doc.test.ts` falha se a página estiver velha ou faltar imagem |
| Diferenças da spec | Cenários 19 e 24 têm uma pergunta antes do recibo: "50 mil" está numa parte da frase sem "vendo"/"faturo" (design, decisão 3: valor sem gatilho na oração é perguntado) e "25 mil" não diz o período (spec: "Amount with no period"). O cenário 21 pergunta qual dos dois valores vale, como a spec pede. Os cenários 11 e 22 preenchem só o que a frase diz; a atividade (11) e o perfil (22) são perguntados pelo próprio simulador, no modo uma pergunta por vez |

## 24/12/2026: impressão e PDF

O resultado impresso (ou salvo em PDF) virou a "Nota da simulação" do guia da marca (`docs/brand/guia.md`, "Saídas" e "Impressão"; modelo em `docs/brand/v2/V2-Recibo.dc.html`).

| Antes | Agora |
| --- | --- |
| Prancheta vazia com o prendedor na primeira página | Some na impressão, junto com a introdução da página |
| Cada opção do PME forçava uma página nova (8 páginas, metade quase vazias) | As caixas seguem na mesma página e só os títulos, linhas de tabela e blocos pequenos evitam quebra |
| Fundo de papel, recortes, fita amarela serrilhada e gráfico | Folha branca; caixas com borda de tinta e rótulo em versalete; o gráfico sai (a tabela ano a ano fica) |
| Endereço completo depois de cada link | Só o texto da base legal |
| Sem cabeçalho nem data | Cabeçalho de nota: "Emitida por CalculaNF", "Sem valor fiscal" com a data, o simulador e os dados informados |
| Rodapé só no fim | Em toda página, na margem: calculanf.com.br, data, fonte (calculadora oficial RTC da Receita Federal), versão do banco, aviso educativo e "página N / total" |
| Passos fechados (memória do motor) não saíam | Abertos ao imprimir e fechados de novo depois; os campos avançados de entrada ficam fechados |
| Calculadora de itens impressa como formulário | Cada campo vira uma caixa com rótulo e valor; botões e avisos de tela saem |

| Onde | O quê |
| --- | --- |
| `src/components/NotaImpressao.tsx` + `.css` | Cabeçalho e rodapé, só na impressão |
| `src/lib/nota-impressao.ts` | Nome do simulador, data, linha do rodapé, abrir os passos (testes em `nota-impressao.test.ts`) |
| `src/styles/print.css` | Regras gerais da nota (A4, margens, o que some) |
| `e2e/impressao.spec.ts` | PME, empresas e comparativo: cabeçalho, nada de prancheta, gráfico ou URL, passos abertos, rodapé; o PDF do PME cabe em até 6 páginas |

PDFs conferidos página a página: PME com 6 páginas (eram 8, com páginas quase vazias), empresas 4, comparativo 3, itens 3.

## 23/12/2026

| Item | Estado |
| --- | --- |
| Simuladores em produção recusavam o banco ("dados corrompidos") | Corrigido no PR #113: o `version.json` da release tinha sido trocado pelo de outro build. O deploy agora publica o hash do banco que serve e avisa quando a release discorda. O arquivo da release continua com o hash errado: o dono pode substituí-lo (`gh release upload ... version.json --clobber`) quando quiser |
| A CSP bloqueava o script do tema | Corrigido no PR #113: o pós-build acrescenta o hash de cada script inline. O único script ainda bloqueado vem do Rocket Loader do Cloudflare, que reescreve os scripts da página (conferido em 23/12/2026); não afeta o site |
| Continha (`add-assistant-mascot`) | No ar (PR #112). Grupos #114 a #119 concluídos |
| "Encontrou um problema?" | Saiu da bola flutuante e foi para o menu (barra no computador, Sumário no celular). Ajuste de largura da barra no PR #120 |
| Continha sumia ao abrir no celular | Corrigido no PR #121: ela aparece no topo do painel. Saiu também um "Encontrou um problema?" extra na barra do celular |
| 92 respostas novas da Continha | Aprovadas pelo dono (PR #121). Onde o rascunho dizia mais que o trecho, a resposta virou as palavras da fonte. A busca passou a pesar cada palavra pela raridade, para a base maior |
| Avisar de resposta errada ou pedir resposta | PR #122: botões na Continha abrem o relato já preenchido com a pergunta, a entrada e a versão da base. Nada sai antes de a pessoa enviar |
| Dependabot | #105 a #109 aceitos; #110 (TypeScript 7) fechado, quebra o build |
| Faxina | Issues de grupos já concluídos fechadas. Os grupos 7 e 8 de `add-site-shell` apontam para onde foram feitos (`add-legacy-vs-new-comparison` 11 e 9) |
| Calculadora de itens (`add-invoice-item-calculator`) | Grupos 1 a 4 nos PRs #132, #133, #134 e #136: listas oficiais em paridade, estado, erros por item, leitura da memória, arquivos, link e a tela. Falta a conferência visual do dono (4.5) |
| Segurança | Cabeçalhos conferidos no site e toda semana (`headers.yml`, passou pelo GitHub depois que o dono desligou o Bot Fight Mode), proteção da `main` verificada, gitleaks antes de cada commit (`uv tool install pre-commit` e depois `pre-commit install`), `docs/seguranca.md` (PRs #135 e #137). Grupo `add-security-hardening` completo |

### O que falta para o dono

| Item | Como |
| --- | --- |
| Conferências visuais | Feitas pelo dono em 23/12/2026: calculadoras, Continha, navegadores, tema escuro e logo. Velocidade medida com o Lighthouse no celular (nota 100, LCP até 1,3 s, CLS até 0,008) |
| Medição (relatório mensal, 3.1) | Em espera por decisão do dono (23/12): sem relatório do Umami por enquanto. Quando quiser, o dono exporta o CSV e pede a análise |

### O que ainda está aberto

| Item | Situação |
| --- | --- |
| Medição 3.1 | Em espera por decisão do dono |
| Rocket Loader do Cloudflare | Desligado pelo dono em 26/12/2026 (conferido no site). Precisa continuar desligado por causa dos anúncios |

## Conferência no site no ar (23/12/2026)

| O que | Resultado |
| --- | --- |
| 20 páginas, computador e celular, temas claro e escuro | 80/80: resposta 200, sem erro no console, sem violação de CSP além da do Rocket Loader, axe sem violações, sem rolagem lateral |
| Calculadoras (testes e2e só de leitura apontados para o site) | 142/142. O teste de tempo de recálculo passou sozinho; em paralelo, com seis navegadores na mesma máquina, levou 5,2 s |
| Formulários de contato | Turnstile carrega nos três; envio, confirmação e erro do servidor conferidos com um `/api/forms` falso |
| `/api/forms` real | GET dá 405, corpo inválido dá 400, token falso dá 403 (nada é enviado antes do Turnstile) |
| Relato de erro | Suíte `relatar-erro` passou no site no ar, com envio falso |
| Achado | Crédito das compras no simulador de empresas aparecia como "− -R$". Corrigido |

## O que mudou em 22/12/2026 (segunda rodada)

| Problema | Correção |
| --- | --- |
| O site ia ao ar sem CSS e com o menu impresso como texto | Estilos importados no layout; navegação e rodapé refeitos |
| O visual não seguia a direção "Caderneta & Recibo" | Refeito a partir das pranchas v2: barra de vidro, folhas de papel com rasgo, vinco e pintinhas sorteados por página (`src/lib/folha.ts`), ladrilhos Metro, botão trapézio, links com sublinhado coral, carimbo, fita, tema escuro "mesa à noite" e menu "Sumário" no celular |
| O fundo de símbolos não tinha profundidade | 3 camadas como na prancha (44, 110 e 240 px; desfoque 0, 3 e 11 px), redondo e itálico, pastéis e lima, cada camada rolando numa velocidade; parado com "reduzir movimento" |
| As páginas "em breve" mostravam trimestres de lançamento que ninguém definiu | Removidos. As páginas dizem o que a calculadora vai responder, a partir do roadmap |
| O formulário nunca enviava: o script do Turnstile não carregava, os formulários não eram hidratados, e o worker chamava uma API de e-mail que não existe e respondia "sucesso" mesmo sem enviar | Formulário único (`MessageForm.tsx`) com Turnstile explícito; worker reescrito com a lógica testada em `workers/lib/forms.ts`; erro real quando o envio falha |
| O limite de envios zerava a cada requisição | Contador por hora no KV, guardando só o hash do e-mail |
| Envio de ponta a ponta | Testado em 22/12/2026: mensagem enviada pelo formulário de Contato chegou no Gmail do dono (aba Promoções) |
| Tarefas dos grupos 7 e 8 de `add-site-shell` marcadas sem verificação | Desmarcadas: os componentes existem, mas nenhuma página os usa e nada os testa |

## Comparativo no ar (22/12/2026)

O `/comparativo` está publicado, com os dados legais aprovados (PR #59) e o motor oficial rodando no navegador (PR #62). A segunda visita usa o banco guardado no cache, sem baixar de novo (conferido no site publicado).

| Tarefa de `add-legacy-vs-new-comparison` | Por que está aberta |
| --- | --- |
| 5.1 e 5.2 | Falta escolher o anexo pela tabela `ATIVIDADE_SIMPLES_NACIONAL` (hoje o visitante escolhe). Faltam também o sublimite estadual de R$ 1,8 milhão, a CPP fora do DAS no Anexo IV, o limite proporcional do MEI no primeiro ano e o método do CGSN para os primeiros meses |
| 5.3 | O teste do Simples dentro da estimativa de hoje usa dados de exemplo, não o banco |
| 7.2 | Os passos do cálculo estão no componente do resultado. Falta separar em `passos.ts` com teste |
| 9.1 | Conferência visual do dono nos dois temas |
| 12.6 | Conferência do dono no celular e no computador |

### Testes de navegador (`npm run test:e2e`)

O job `e2e` do CI roda o Playwright no site montado, com o banco oficial, no desktop e no celular. A publicação só acontece com ele verde.

| Teste | O que confere |
| --- | --- |
| Formulário | As respostas dão a conclusão esperada (R$ 865,00 hoje, R$ 2.094,86 em 2033), a tabela de 8 anos e o gráfico |
| Leitor de tela | O gráfico é uma imagem com todos os anos no nome, e a tabela repete os números |
| Assistente | Uma pergunta por vez dá o mesmo resultado do formulário, e trocar de modo no meio mantém as respostas |
| "Não sei" | A ficha diz onde achar a resposta; a pergunta mais fácil do regime responde por você; o ISS suposto aparece no resultado |
| Ajuda | O botão "?" abre a explicação. Ele abre com clique ou toque, não ao passar o mouse, porque no celular não existe "passar o mouse" |
| Alíquota editada | Mudar a CBS de referência muda 2033, e o cálculo não trava a página |
| Link | O link compartilhado reabre as respostas e o resultado |
| axe | Nenhuma violação WCAG 2.1 AA, nos temas claro e escuro |
| Impressão A4 | Esconde as perguntas, mantém o aviso, abre os passos, cabe na largura e sai sempre em papel claro |

O cálculo completo leva cerca de 105 ms neste PC. Por isso o motor roda num Web Worker (`motor.worker.ts`), e a página não trava.

Os componentes antigos do simulador e do compartilhamento (`SimulatorShell`, `FormField`, `GuidedAssistant`, `ProfileSelector`, `ShareButtons` etc.) foram removidos: nenhuma página os usava, e os novos ficam em `src/components/simulador/` e `src/components/comparativo/`.

| Valor | Situação |
| --- | --- |
| ICMS de MT | Fora dos dados: o visitante digita. Precisa de conferência manual da Lei 7.098/1998, art. 14, I |
| ICMS de MS em 2027 (19%) | Não entrou: só há fonte de imprensa. Até lá, repete 17% com o aviso |
| IBS de 2029 em diante | Teto de 26,5% da LC 214 (art. 475) menos a CBS, decidido pelo dono |

## Simulador PME (22/12/2026)

O `/simulador-pme` tem tela, e o cálculo e a consulta de CNPJ estão em `src/pme/` (ver [`simulador-pme.md`](simulador-pme.md)). Os grupos 1 a 8 de `add-small-business-simulator` estão concluídos.

| Tarefa | Por que está aberta |
| --- | --- |
| 9.3 | Conferência do dono no celular e no computador, nos dois temas |

A tarefa 7.2 foi fechada sem mudança: em 22/12/2026, `curl -I https://calculanf.com.br/` mostrou que nem o GitHub Pages nem o Cloudflare enviam `Content-Security-Policy`. Por isso a consulta à BrasilAPI não é bloqueada. Se um dia o site ganhar uma CSP, `https://brasilapi.com.br` precisa entrar em `connect-src`.

## Relatar um erro (22/12/2026)

Em toda página, uma bolinha de papel amassado no canto inferior direito abre o formulário. O relato vira uma issue com o label "relato do site", atribuída ao dono (change `add-error-report`).

| Peça | Onde |
| --- | --- |
| Tela | `src/components/RelatarErro.tsx` (montado no `BaseLayout` com `client:idle`) |
| Regras (remoção de dados pessoais, issue, limite) | `src/lib/relato.ts`, usado pela página e pelo Worker |
| Worker | Ação `erro` em `workers/forms.ts`, com o segredo `GITHUB_ISSUES_TOKEN` (já salvo pelo dono) |

| Tarefa | Por que está aberta |
| --- | --- |
| 3.3 | O Worker precisa ser publicado (`npx wrangler deploy`) e o dono precisa mandar um relato de verdade pelo site |

## Pendências

A revisão completa das specs, com erros, lacunas e as perguntas P1 a P10, está em [`revisao-specs.md`](revisao-specs.md). Nenhuma spec muda antes das respostas.

| Item | O que falta | Quem |
| --- | --- | --- |
| Revisar as specs dos simuladores | `add-legacy-vs-new-comparison`, `add-small-business-simulator`, `add-company-simulator` e `add-invoice-item-calculator` têm proposal e specs. Depois da revisão vêm design e tasks | Dono |
| Regra de encaminhamento no painel | Criar `contato@calculanf.com.br` → Gmail em Email Routing → calculanf.com.br → Routing rules | Dono |
| `add-site-shell` grupos 7 e 8 | Ligar os componentes de compartilhamento e do simulador a uma tela real, refazê-los no visual da marca e testar | Agente, junto com o primeiro simulador |
| `add-site-shell` 6.4 | Busca no glossário | Agente |
| `add-site-shell` 12.1 e 12.2 | axe-core de verdade, com Playwright, e navegação por teclado | Agente |
| `add-site-shell` 11.5, 13.5 e 13.6 | Core Web Vitals no celular, conferência em Chrome, Firefox e Safari, e do tema escuro | Dono (visual) |
| `add-brand-identity` 7.5 e 7.6 | Logo nos navegadores e tema escuro contra o guia de marca | Dono (visual) |
| Dependências sem aprovação registrada | `@astrojs/sitemap` (necessária), `preact-render-to-string`, `@types/react` e `@types/react-dom` (removíveis). No CI também entram `@lhci/cli` e `serve` | Dono |
| `scripts/fetch-data.ts` | Só funciona no Windows, porque usa PowerShell para descompactar | Agente |
| Nome das releases | A spec diz `data-<commit-12>`; o workflow usa o commit completo | Decidir |

## Depois

Siga a ordem do [`roadmap.md`](roadmap.md):

1. `add-security-hardening` e `add-usage-analytics` (4 e 5 no roadmap).
2. `add-legacy-vs-new-comparison`, a primeira calculadora com tela (6 no roadmap).
3. As demais changes.

A revisão das specs dos simuladores pode andar em paralelo; sem ela, nenhuma calculadora ganha tela.
