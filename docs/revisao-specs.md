# Revisão das specs (22/12/2026)

Revisão de todas as changes abertas em `openspec/changes/`: proposal, specs, design e tasks, conferidos entre si, contra o roadmap, contra o guia de marca, contra o banco oficial e contra a lei. Nada nas specs foi alterado; cada correção espera a sua decisão.

Legenda: **Erro** = afirmação errada ou contradição. **Lacuna** = falta um requisito, e isso já causou ou vai causar implementação errada. **Pergunta** = regra de negócio que só você decide.

## Resumo

| Change | Situação | Erros | Lacunas | Perguntas |
| --- | --- | --- | --- | --- |
| `add-site-shell` | Implementada em parte (pelo opencode); specs e design escritos por ele | 5 | 6 | 2 |
| `add-brand-identity` | Implementada; não passa no `openspec validate` | 1 | 0 | 0 |
| `add-legacy-vs-new-comparison` | Só proposal e specs | 2 | 3 | 2 |
| `add-small-business-simulator` | Só proposal e specs | 2 | 4 | 3 |
| `add-company-simulator` | Só proposal e specs | 1 | 1 | 2 |
| `add-invoice-item-calculator` | Só proposal e specs | 0 | 1 | 0 |
| `add-security-hardening` | Só proposal e specs | 1 | 1 | 1 |
| `add-usage-analytics` | Só proposal e specs | 1 | 1 | 2 |
| `add-monetization` | Só proposal e specs | 0 | 2 | 4 |

## 1. `add-site-shell`

| # | Tipo | Onde | Problema | Proposta |
| --- | --- | --- | --- | --- |
| 1.1 | Erro | `design.md`, decisão 2 | Diz que "o motor já tem uma camada de interface em Preact". O motor nunca teve interface | Corrigir o texto |
| 1.2 | Erro | `design.md`, decisões 4 e 5 | Descreve o tema com um componente Preact de dois estados e o parallax com `translateZ` em `src/engine/parallax.ts`. O `translateZ` não move nada sem perspectiva, e o arquivo mudou de lugar | Atualizar para o que existe: tema Claro/Escuro/Auto em `tema.ts`; parallax em `src/lib/parallax.ts`, com 3 camadas, desfoque e rolagem por camada |
| 1.3 | Erro | `design.md`, decisão 7 × `result-sharing` × tarefa 7.7 | O design diz que o CNPJ entra no link compartilhado **só se a pessoa pedir** (opt-in); a spec e a tarefa dizem que entra **a não ser que ela desmarque** (opt-out) | Pergunta P1 |
| 1.4 | Erro | Tarefa 9.1 marcada `[x]` | A página Sobre não mostra a versão do motor nem a do banco | Desmarcar e fazer |
| 1.5 | Erro | `calculation-transparency` × `tasks.md` | A spec exige a página "Como calculamos", mas não existe tarefa para ela, nem a página | Criar a tarefa |
| 1.6 | Lacuna | `site-shell`, parallax | A spec não diz tamanhos, desfoque, itálico nem lima. Por isso o opencode entregou símbolos pequenos e apagados | Escrever o requisito com os números da prancha (44/110/240 px, desfoque 0/3/11 px, redondo e itálico, pastéis e lima, velocidade por camada) |
| 1.7 | Lacuna | `site-shell` e `guided-input` | O proposal promete as peças do guia (post-it de ajuda, ficha do "Não sei", modal de folha arrancada, aviso em fita, menu "Sumário"), mas nenhuma spec as exige | Um requisito "Componentes seguem `docs/brand/guia.md`" com um cenário por peça |
| 1.8 | Lacuna | `guided-input`, "Não sei" | A spec aceita "usar um padrão ou pular". O roadmap pede perguntas mais fáceis que levam à resposta, ou ensinar onde achar a informação | Alinhar a spec ao roadmap |
| 1.9 | Lacuna | `site-shell`, tema | A spec diz "um botão manual"; o guia pede Claro/Escuro/Auto | Alinhar (já implementado assim) |
| 1.10 | Lacuna | `site-shell`, layout | A spec manda o menu virar hambúrguer abaixo de 768 px. Com 7 itens, a barra não cabe até 1100 px | Mudar para "quando os itens não couberem" ou 1100 px |
| 1.11 | Lacuna | `guided-input`, perfil | "Antes de qualquer simulador, escolher perfil". A calculadora de itens (para contadores) e o comparativo não usam perfil | Perfil só nos simuladores PME e empresa |
| 1.12 | — | Grupos 7 e 8 | Componentes de compartilhamento e do simulador existem sem uso (desmarcados hoje) | Mover essas tarefas para a primeira change de simulador |
| 1.13 | — | `design.md`, perguntas abertas | DNS no Cloudflare e sitemap estático já estão feitos | Fechar as perguntas; falta só P2 |

## 2. `add-brand-identity`

| # | Tipo | Problema | Proposta |
| --- | --- | --- | --- |
| 2.1 | Erro | O `.openspec.yaml` tem as chaves `name` e `title`, que o OpenSpec não reconhece, e por isso o `skip_specs` é ignorado: `openspec validate` falha | Trocar para `x-name`/`x-title` (sem mudar comportamento) |

## 3. `add-legacy-vs-new-comparison`

| # | Tipo | Onde | Problema | Proposta |
| --- | --- | --- | --- | --- |
| 3.1 | Erro | `transition-schedule`, cenário 2026 | "Impostos atuais inteiros **mais** CBS e IBS de teste" faz 2026 parecer 1% mais caro. Em 2026 o valor de teste é compensado com PIS/Cofins, e quem cumpre as obrigações acessórias fica dispensado de recolher (LC 214, arts. 345 a 348) | Cenário: em 2026 a carga efetiva é a do sistema atual; o teste aparece como informação |
| 3.2 | Erro | `transition-schedule`, cenário 2027 | Falta que em 2027 e 2028 a CBS é reduzida em 0,1 ponto (LC 214, art. 347) e o IBS é cobrado a 0,05% estadual + 0,05% municipal (ADCT, art. 127). Falta também o início do Imposto Seletivo em 2027 (a confirmar no texto da lei) | Completar o cenário, com os artigos |
| 3.3 | Lacuna | `transition-schedule` | "Parte reduzida de ICMS e ISS" sem os números. A EC 132 fixa 90%, 80%, 70% e 60% das alíquotas de 2029 a 2032 | Pôr a tabela no requisito |
| 3.4 | Lacuna | `legacy-tax-estimation`, Simples | O comparativo precisa calcular a parte do DAS de quem está no Simples, mas o cálculo do Simples só é especificado na change 7 (`add-small-business-simulator`), que vem depois | Mover `simples-nacional-calculation` para esta change, ou excluir o Simples do comparativo até lá |
| 3.5 | Lacuna | Todas as specs | Citam a LC 214/2025, mas ela já foi alterada pela LC 227/2026 | Citar "LC 214/2025, com as alterações da LC 227/2026" e conferir os artigos |
| P | Pergunta | proposal | Fonte das alíquotas médias de ICMS e ISS; PIS/Cofins padrão cumulativo (3,65%) ou não cumulativo (9,25%) | Você decide |

## 4. `add-small-business-simulator`

| # | Tipo | Onde | Problema | Proposta |
| --- | --- | --- | --- | --- |
| 4.1 | Erro | proposal | "O banco da Receita não tem as tabelas dos anexos." Ele tem a ligação atividade → anexo, com e sem fator R (`ATIVIDADE_SIMPLES_NACIONAL`, a partir de 2027). Não tem as faixas e alíquotas | Usar a tabela oficial para o anexo e transcrever só as faixas |
| 4.2 | Erro | `direct-taxes-calculation` | O requisito diz "parâmetro faltando **para** o cálculo"; o cenário permite repetir o último valor se marcado "repetido até atualizar". Os dois se contradizem | Pergunta P3 |
| 4.3 | Lacuna | `direct-taxes-calculation`, INSS | Só fala do Anexo III. No Anexo IV (advocacia, construção, vigilância, limpeza) a contribuição patronal de 20% é paga fora do DAS. O perfil "outros regulamentados" inclui advogados | Cenário para o Anexo IV |
| 4.4 | Lacuna | Lucro Presumido | O ISS fixo das sociedades uniprofissionais (médicos, advogados, contadores) muda muito o resultado e não aparece | Incluir, ou listar em "o que não consideramos" |
| 4.5 | Lacuna | `direct-taxes-calculation` | Lucro Presumido: a LC 224/2025 aumentou a presunção para parte das empresas | Citar no requisito de parâmetros |
| 4.6 | Lacuna | dependências | Usa a transição e a estimativa do sistema atual da change 6 sem dizer | Declarar a dependência |
| — | A conferir | `owner-income` | O exemplo de R$ 11.530 de pró-labore (fator R de 28% sobre R$ 494.000/ano) bate na conta (R$ 11.526,67), mas a afirmação de que o Anexo III compensa o IR extra só se prova no teste | Virar teste no design |
| P | Pergunta | proposal | Incluir Carnê-Leão (autônomo pessoa física)? Empate técnico em 1%? | Você decide |

## 5. `add-company-simulator`

| # | Tipo | Onde | Problema | Proposta |
| --- | --- | --- | --- | --- |
| 5.1 | Erro | proposal ("Why") e `company-simulator` | Sugere que o crédito amplo de CBS/IBS favorece o Lucro Real. Na reforma, CBS e IBS são não cumulativos para **todas** as empresas fora do Simples: Lucro Presumido e Lucro Real têm o mesmo direito a crédito. A partir de 2027, a diferença entre os dois é só IRPJ e CSLL (até 2026, também PIS/Cofins cumulativo × não cumulativo) | Reescrever o "Why" e o requisito "créditos onde o regime permite" |
| 5.2 | Lacuna | `direct-taxes-calculation` | Depende de a change 7 estar arquivada (a capacidade nasce lá) | Registrar a ordem |
| P | Pergunta | proposal | Lucro pedido como margem ou calculado? Prejuízo fiscal e incentivos dentro ou fora? | Você decide |

## 6. `add-invoice-item-calculator`

| # | Tipo | Problema | Proposta |
| --- | --- | --- | --- |
| 6.1 | Lacuna | Conferido: o banco tem NCM (15.162) e NBS (1.237) com descrição, e o motor devolve `memoriaCalculo`. Mas `guided-input` obriga modo assistente e perfil em "todo simulador", o que não serve para uma tela de contador | Isentar esta tela de perfil e assistente |

## 7. `add-security-hardening`

| # | Tipo | Problema | Proposta |
| --- | --- | --- | --- |
| 7.1 | Erro | A pergunta aberta ("quando o repositório fica público?") já está respondida: ele é **público**. CodeQL, varredura de segredos e proteção de branch já podem ser ligados | Fechar a pergunta |
| 7.2 | Lacuna | A CSP precisa liberar o Turnstile (script e frame em `challenges.cloudflare.com`) e os scripts inline do tema e do JSON-LD (por hash) | Listar no design |
| P | Pergunta | O worker é publicado da sua máquina. Publicar pelo CI (com `CLOUDFLARE_API_TOKEN`)? | Você decide |

HTTPS, redirecionamento de `www` e Cloudflare na frente já funcionam; viram tarefas de verificação.

## 8. `add-usage-analytics`

| # | Tipo | Problema | Proposta |
| --- | --- | --- | --- |
| 8.1 | Erro | O proposal e o relatório falam em **estado**; o requisito de medição só registra **país** | Dizer de onde vem o estado (Umami dá região) ou tirar |
| 8.2 | Lacuna | `docs/monetizacao.md` ainda diz "GA4, Plausible ou GoatCounter, a decidir", e a change escolheu Cloudflare Web Analytics + Umami | Atualizar o documento |
| P | Pergunta | Aprovar o Umami Cloud (serviço novo de terceiro)? Grupo mínimo de 20 nos relatórios? | Você decide |

## 9. `add-monetization`

| # | Tipo | Problema | Proposta |
| --- | --- | --- | --- |
| 9.1 | Lacuna | `guides-content` exige data de publicação, revisão e fontes nos guias. Os dois guias já publicados não têm nada disso | Aplicar já aos guias existentes |
| 9.2 | Lacuna | O guia publicado "Como usar a calculadora" descreve telas que não existem (perfis, botão "Não sei", modo assistente) | Tirar do ar até existir simulador, ou reescrever |
| P | Pergunta | Programas de afiliados; quantos guias antes do AdSense; quem escreve os guias; limites de anúncios por tela | Você decide |

## Documentos fora das specs

| Documento | Problema |
| --- | --- |
| `docs/roadmap.md` | A coluna de status diz que `add-brand-identity` e `add-site-shell` estão concluídas; não estão |
| `docs/monetizacao.md` | Medição desatualizada (ver 8.2) |

## Perguntas para você

| # | Pergunta | Opções |
| --- | --- | --- |
| P1 | CNPJ no link compartilhado | (a) entra, com caixa para tirar (como está na spec); (b) só entra se a pessoa marcar |
| P2 | Quem escreve o glossário e os guias | você; um contador revisa; rascunho assistido revisado por você |
| P3 | Parâmetro legal sem valor para o ano simulado (teto do INSS, salário mínimo) | (a) para o cálculo com aviso; (b) repete o último valor, marcado como "repetido até atualizar" |
| P4 | Comparativo: alíquotas médias de ICMS/ISS e PIS/Cofins padrão | ver 3 |
| P5 | Simulador PME: Carnê-Leão; empate em 1% | ver 4 |
| P6 | Simulador empresa: margem × cálculo; prejuízo fiscal | ver 5 |
| P7 | Publicar o worker pelo CI | sim / não |
| P8 | Umami Cloud; grupo mínimo 20 | ver 8 |
| P9 | Monetização: afiliados, número de guias, autoria, limites de anúncios | ver 9 |
| P10 | Simples no comparativo | (a) trazer o cálculo do Simples para a change 6; (b) comparativo sem Simples até a change 7 |

## Fontes conferidas

- LC 214/2025, arts. 345 a 348: [Planalto](https://planalto.gov.br/ccivil_03/leis/lcp/Lcp214.htm), [texto compilado](https://www.planalto.gov.br/ccivil%5F03/leis/lcp/Lcp214compilado.htm).
- LC 227/2026: [Câmara](https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-227-13-janeiro-2026-798657-publicacaooriginal-177770-pl.html).
- Material da Receita Federal (maio/2026): [curso CFC/RFB, módulo 1](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/reforma-tributaria-do-consumo/curso/material-de-apoio/curso-cfc-rfb-modulo-1-mombelli_maio-2026-final.pdf).
- IBS de 0,05% + 0,05% em 2027 (ADCT, art. 127): [Resolução CGIBS nº 14/2026](https://www.cgibs.gov.br/upload/arquivos/202607/31144942-resoluc-ao-cgibs-n-14-de-29-de-julho-de-2026-proposta-percentual-ibs-cgibs-2027.pdf).
- IPI zero exceto Zona Franca (ADCT, art. 92-B): [Suframa, nota técnica nº 14/2025](https://www.gov.br/suframa/pt-br/centrais-de-conteudo/estudos/nota-tecnica-no-14-2025-novo-marco-regulatorio-da-zona-franca-de-manaus-e-areas-de-livre-comercio-com-a-reforma-tributaria).
- Crédito de CBS/IBS igual no Lucro Presumido e no Real: [InfoMoney](https://www.infomoney.com.br/business/recolhimento-de-ibs-e-cbs-lucro-presumido/), [Omie](https://www.omie.com.br/blog/veja-impactos-da-reforma-tributaria-no-lucro-presumido-saiba-como-funcionam-o-iva-dual-as-novas-aliquotas-e-o-aproveitamento-de-creditos-em-2026/). Conferir no texto da LC 214 antes do design.
- Banco oficial: tabelas `ATIVIDADE_SIMPLES_NACIONAL`, `NCM`, `NBS` e `ALIQUOTA_REFERENCIA` (esta só tem 2026).

## Respostas do dono (22/12/2026) e o que mudou

| # | Resposta | Aplicado em |
| --- | --- | --- |
| P1 | (a) CNPJ entra no link, com caixa para tirar | `add-site-shell/design.md` (decisão 7) |
| P2 | Rascunho assistido, revisado e aprovado pelo dono | `add-site-shell/design.md`, `add-monetization/proposal.md` |
| P3 | (b) repete o último valor conhecido e avisa | `direct-taxes-calculation` |
| P4 | ICMS pela alíquota padrão do estado escolhido (lei estadual); ISS digitado, "Não sei" usa 5%. PIS/Cofins segue o regime | `legacy-tax-estimation` |
| P5 | Carnê-Leão entra; empate abaixo de 1% (rever depois das primeiras simulações); ISS fixo de sociedades profissionais entra no cálculo | `small-business-simulator` |
| P6 | Lucro é perguntado; "Não sei" mostra a margem de equilíbrio; prejuízo fiscal opcional (limite legal de 30%) | `add-company-simulator` |
| P7 | Worker publicado pelo CI | `add-security-hardening` |
| P8 | Umami aprovado se custo zero: o plano Hobby é grátis | `add-usage-analytics/proposal.md` |
| P9 | Só anúncios por enquanto, no máximo 2 por página; AdSense depois de 10 guias; afiliados depois | `add-monetization`, nova `add-partner-offers` |
| P10 | Simples entra no comparativo | `simples-nacional-calculation` movida para `add-legacy-vs-new-comparison` |

Correções sem decisão de negócio também aplicadas: 1.1–1.3, 1.5–1.11, 1.13, 2.1, 3.1–3.3, 3.5, 4.1, 4.3, 4.5, 4.6, 5.1, 5.2, 6.1, 7.1, 7.2, 8.1, 8.2 e o roadmap. `openspec validate --all` passa.
