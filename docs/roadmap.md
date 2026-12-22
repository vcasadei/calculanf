# Roadmap — CalculaNF

**CalculaNF** (`calculanf.com.br`): site 100% estático, sem backend, hospedado de graça (GitHub Pages atrás do Cloudflare), que roda o cálculo oficial da Reforma Tributária do Consumo (LC 214/2025) no navegador, em celular e desktop. O cálculo do regime novo reaproveita as regras e tabelas do repositório oficial [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular).

O público principal é **leigo**: MEI, PJ de tecnologia, médicos e outros autônomos, donos de pequenos negócios. O site é monetizado com anúncios e afiliados (ver [monetizacao.md](monetizacao.md)) e usa só serviços gratuitos.

O trabalho é dividido em changes do OpenSpec (schema `casadei`). Cada change passa por `proposal → specs → design → tasks → apply → archive`.

## Changes planejadas (na ordem de entrega)

| # | Change | Entrega | Depende de | Status |
|---|---|---|---|---|
| 1 | `add-rtc-tax-engine` | Motor de cálculo CBS/IBS/IS no navegador (sql.js + bigdecimal.js) + banco oficial + paridade contra respostas geradas pela API da Receita | — | **concluída** (80/80 tarefas; 7 bloqueadas por dependência externa) |
| 2 | `add-brand-identity` | Logo, paleta clara/escura, tipografia, tom de voz e guia de marca da CalculaNF | — | implementada; falta a conferência visual (tarefas 7.5 e 7.6) |
| 3 | `add-site-shell` | Site publicado com o domínio: páginas pré-renderizadas para SEO, layout responsivo, tema claro/escuro, fundo em parallax, navegação, modo formulário x assistente, compartilhamento, páginas institucionais e formulários | 2 | em andamento: páginas no ar; faltam a página "Como calculamos", as versões na página Sobre, a busca do glossário e os testes de acessibilidade. Os grupos 7 e 8 (compartilhamento e tela do simulador) ficam para o primeiro simulador |
| 4 | `add-security-hardening` | Cloudflare grátis na frente do site (HTTPS, DDoS, firewall, limite de requisições), cabeçalhos de segurança, anti-robô nos formulários, varredura de dependências e de código no GitHub | 3 | specs para revisão |
| 5 | `add-usage-analytics` | Medição anônima de acessos: páginas, origem (país/estado, site de onde veio), aparelho e navegador, perfis e telas mais usados | 3 | specs para revisão |
| 6 | `add-legacy-vs-new-comparison` | Sistema atual (PIS/COFINS/ICMS/ISS/IPI) x novo (CBS/IBS/IS), com o ano a ano da transição 2026–2033 em gráfico; inclui o cálculo do Simples Nacional e do MEI | 1, 3 | specs revisadas e fechadas; próximo: design |
| 7 | `add-small-business-simulator` | Simples Nacional (normal ou com IBS/CBS "por fora") x regime regular, por perfil, incluindo Carnê-Leão (autônomo pessoa física), IR e INSS do sócio e a melhor divisão entre pró-labore e lucro; mostra a opção de menor carga | 1, 3, 6 | specs revisadas; 1 ponto para pesquisar no design |
| 8 | `add-monetization` | Anúncios com consentimento LGPD (no máximo 2 por página), páginas de conteúdo e aprovação no AdSense | 3, 5 | specs revisadas |
| 8b | `add-partner-offers` | Afiliados no resultado (contabilidades online, emissores de nota, contas PJ) | 8 | proposta; programas a pesquisar |
| 9 | `add-company-simulator` | Lucro Presumido e Lucro Real (o crédito de CBS/IBS é igual nos dois; a diferença está no IRPJ e na CSLL) | 1, 6, 7 | specs revisadas; 1 pergunta aberta (incentivos fiscais) |
| 10 | `add-invoice-item-calculator` | Cálculo item a item (NCM/NBS, cClassTrib), como o `POST /regime-geral` | 1, 3 | specs para revisão (baixa prioridade) |

As changes 1 e 2 não dependem uma da outra e podem andar em paralelo.

### Futuro (registrado, sem data)

| Change | Ideia |
|---|---|
| `add-tax-assistant` | Assistente com IA que responde perguntas em português no navegador. Detalhes na seção "Assistente com IA". *Nice to have*: só depois que o site estiver no ar. |

## Experiência do usuário

| Tema | Diretriz |
|---|---|
| Dois modos | Toda simulação tem **modo formulário** (preenche tudo e vê o resultado) e **modo assistente** (perguntas uma a uma, em linguagem simples, que montam as mesmas entradas). O usuário troca de modo sem perder o que já preencheu. |
| Leigo primeiro | Nenhum termo técnico sem explicação (CBS, IBS, cClassTrib, NCM). Exemplos do dia a dia, valores em reais e resultado com uma frase de conclusão ("Na opção X você paga R$ Y a menos por mês"). |
| Telas | Uma tela por visualização: início, comparativo antigo x novo, simulador pequena empresa, simulador empresa, cálculo por item, guias. |
| Perfis | O usuário escolhe um perfil e o simulador já vem com as perguntas e premissas certas: **PJ de tecnologia** (dev, designer, consultor), **MEI**, **médicos e profissionais de saúde**, **outros autônomos regulamentados** (advogado, dentista, psicólogo, arquiteto, contador), **comércio** e **serviços em geral**. Cada perfil também vira uma página de conteúdo para busca. |
| Preencher pelo CNPJ | Botão opcional "Preencher com meu CNPJ": consulta os dados públicos do CNPJ e preenche sozinho o que der, mostrando o que foi encontrado para a pessoa confirmar: se é **MEI** ou **Simples Nacional**, a **atividade principal e as secundárias (CNAE)** e, a partir delas, o anexo do Simples; **natureza jurídica**, **porte**, **município/UF** e, quando a empresa declarou, o **regime de tributação** dos anos anteriores (Lucro Presumido/Real). Usa a BrasilAPI (grátis, sem chave, chamada direto do navegador). Só é chamada quando a pessoa clica, com o aviso de que o CNPJ será consultado num serviço público externo. Nomes de sócios, endereço e telefone que a consulta devolve são descartados e nunca exibidos nem guardados |
| Ajuda em cada campo | Todo campo tem um ícone de ajuda com explicação curta em linguagem simples e exemplo. Toda pergunta tem a opção **"Não sei"**, que abre perguntas mais fáceis para descobrir a resposta (ex.: "Você paga todo mês um boleto de valor fixo, o DAS, de cerca de R$ 80?" → provavelmente MEI) ou ensina onde encontrar a informação (cartão CNPJ, Portal do Simples Nacional, pergunta para o contador). Quando a resposta foi deduzida, o resultado avisa que é uma suposição |
| Glossário | Página com os termos (CNPJ, CNAE, MEI, Simples, anexo, fator R, pró-labore, CBS, IBS, crédito), linkada de cada ajuda |
| Compartilhar | Todo resultado pode ser **impresso** (layout próprio para impressão/PDF), **copiado** como texto, enviado pelo **WhatsApp** e por **e-mail**. Tudo é montado no navegador; nada passa por servidor nosso. |
| Visual | Direção v2 "Caderneta & Recibo": papel, recortes e carimbos, sem atrapalhar a leitura. Tema claro, escuro (preto OLED) ou automático, seguindo o sistema por padrão. Regras em [docs/brand/guia.md](brand/guia.md). |
| Fundo parallax | Símbolos de dinheiro e porcentagem ($, R$, %, ¢, +, −, ÷) e outros caracteres especiais, em tamanhos e tons pastéis diferentes, com desfoque variável para dar profundidade em camadas. Respeita `prefers-reduced-motion` e reduz camadas em aparelhos fracos; o conteúdo continua legível por cima. |
| Dispositivos | Celular, tablet e desktop, do menor para o maior. Funciona com toque, mouse e teclado. |

## Transparência

Todo resultado responde, na própria tela, a três perguntas:

| Pergunta | O que o site mostra |
|---|---|
| **De onde vêm os dados?** | Fonte de cada alíquota e regra (tabela oficial da Receita, estimativa oficial ou premissa editável), com a versão das tabelas, a data e o link para o repositório oficial |
| **Como foi calculado?** | Passo a passo do cálculo com as fórmulas e os valores usados (a memória de cálculo da Receita, traduzida para leigo) |
| **Qual a base legal?** | Artigo da LC 214/2025 que fundamenta cada regra, com link (o banco oficial já traz as fundamentações legais) |

Uma página "Como calculamos" explica a metodologia inteira, e o código do site é aberto.

## Páginas institucionais e formulários

| Página | Conteúdo |
|---|---|
| Sobre | Quem faz, por que existe, de onde vêm os dados |
| Termos de uso | Uso educativo e informativo; não é consultoria tributária; sem responsabilidade por decisões tomadas com base no site; recomendação de confirmar com um contador |
| Privacidade | O que é e o que não é coletado (ver "Dados e privacidade"), com quem é compartilhado, direitos do titular (LGPD) |
| Cookies | Lista de cada cookie ou armazenamento, para que serve e como recusar |
| Contato | Formulário de contato geral |
| Pedir funcionalidade | Formulário de sugestões |
| Parcerias | Formulário para contabilidades, empresas e anunciantes |

O aviso "conteúdo educativo, sem valor fiscal, confirme com um contador" aparece junto de todo resultado, além dos termos. Recomendado: revisão dos termos e da política de privacidade por um advogado antes do lançamento.

Os formulários são a única parte com código de servidor, e ele é mínimo: um **Cloudflare Worker** (plano grátis) recebe o envio, confere o anti-robô e manda a mensagem para o e-mail do dono do site pelo **Cloudflare Email Routing** (grátis). Nenhum terceiro guarda as mensagens. **Todo formulário tem verificação anti-robô obrigatória** (Cloudflare Turnstile, grátis, sem quebra-cabeça para a maioria das pessoas); o Worker recusa envio sem token válido. O formulário pede o mínimo (nome, e-mail, mensagem), diz para que os dados serão usados e por quanto tempo serão guardados.

## SEO

| Tema | Diretriz |
|---|---|
| Páginas estáticas (decidido) | Todo conteúdo é gerado como HTML estático no build (não só JavaScript), para o Google indexar; os simuladores rodam por cima dessas páginas |
| Páginas por intenção de busca | Uma página por perfil, por dúvida comum e por atividade, com conteúdo original e útil (sem páginas vazias geradas em massa) |
| Técnico | Títulos e descrições únicos, `sitemap.xml`, `robots.txt`, URLs amigáveis em português, dados estruturados (schema.org), Open Graph para WhatsApp e redes |
| Velocidade | Core Web Vitals verdes no celular: o parallax e os anúncios não podem atrasar o conteúdo nem fazer a página pular |
| Ferramentas | Google Search Console e Bing Webmaster Tools (grátis) |

O gerador de páginas estáticas é o Astro, com Preact nas partes interativas (aprovados na change 3).

## Serviços gratuitos e seus limites

Tudo roda em planos grátis de serviços de terceiros. Cada um tem limite; os números abaixo são aproximados e serão confirmados na change que adotar o serviço.

| Serviço | Para quê | Limite do plano grátis que importa |
|---|---|---|
| GitHub Pages | Hospedar o site | Site de até 1 GB; cerca de 100 GB de transferência por mês (limite flexível). O banco oficial (alguns MB) é baixado por cada visitante novo, então dezenas de milhares de visitas novas por mês chegariam perto |
| Cloudflare Free | DNS, HTTPS, cache, DDoS, firewall, anti-robô | Generoso; poucas regras de firewall personalizadas. O cache do Cloudflare serve os arquivos e alivia o limite do GitHub Pages |
| Cloudflare Workers + Email Routing | Receber os formulários, conferir o anti-robô e repassar por e-mail | Cerca de 100 mil requisições por dia no Worker; e-mail só para endereços verificados (o do dono do site) |
| Cloudflare Web Analytics | Páginas, origem e aparelhos, sem cookies | Grátis |
| Umami Cloud | Eventos de uso anônimos (perfil, simulador, faixa do resultado), sem cookies | Plano grátis com limite mensal de eventos (a confirmar na change 5) |
| GitHub Actions | Build, testes e atualização automática das tabelas | Grátis e sem limite de minutos para repositório público |
| BrasilAPI (CNPJ) | Consulta opcional dos dados públicos do CNPJ | Grátis, sem chave; serviço comunitário sem garantia de disponibilidade, então o simulador funciona normalmente se ele estiver fora do ar |

## Dados e privacidade

O site **não coleta dados pessoais**. O que pode ser medido, sempre de forma anônima:

| Medido (anônimo e agregado) | Nunca medido |
|---|---|
| Páginas e telas acessadas | Nome, e-mail, CPF, CNPJ ou qualquer dado que identifique a pessoa |
| País e estado de origem, site de onde veio | Endereço IP guardado ou ligado ao uso |
| Tipo de aparelho, sistema e navegador | Valores digitados na simulação (faturamento, preços) |
| Perfil escolhido, simulador usado, faixa do resultado (ex.: "Simples sai mais barato") | Histórico individual de uma pessoa |
| Se a pessoa usou ou não o "Preencher com meu CNPJ" | O CNPJ consultado e os dados que voltaram |

"Quem usa e para que usa" é respondido no **agregado** ("38% das simulações são de PJ de tecnologia"), não por pessoa.

**Venda de dados:** só de **relatórios e estatísticas anônimos e agregados** (ex.: tendências de escolha de regime por perfil e estado). Dado anonimizado de verdade não é dado pessoal pela LGPD (art. 12). **Dado que identifica a pessoa não é coletado nem vendido** (decisão de 17/12/2026).

## Segurança (tudo grátis)

| Camada | Ferramenta gratuita |
|---|---|
| DNS, HTTPS, CDN, proteção DDoS | Cloudflare (plano Free) na frente do GitHub Pages |
| Firewall e limite de requisições | Regras do Cloudflare Free |
| Cabeçalhos de segurança (CSP, HSTS etc.) | Regras de transformação do Cloudflare (o GitHub Pages não permite cabeçalhos próprios) |
| Anti-robô nos formulários | Cloudflare Turnstile |
| Dependências vulneráveis | Dependabot |
| Análise de código e segredos | CodeQL e varredura de segredos do GitHub (o schema `casadei` já prevê o gitleaks) |

## Testes

Tudo é testado, e cada change entrega os testes do que ela mesma faz (regra do schema `casadei`: cada cenário BDD das specs vira teste, e a cobertura nunca cai). Nenhum serviço externo é chamado de verdade nos testes do dia a dia; as falhas são simuladas.

| Tipo | O que cobre | Exemplos |
|---|---|---|
| Unitário | Funções isoladas | Aritmética decimal igual ao `BigDecimal`, fórmulas, arredondamentos, montagem e leitura do link |
| Paridade | Motor x API oficial | Os 106 casos da Receita, resposta inteira campo a campo |
| Componente | Cada tela e campo | Ajuda, "Não sei", troca formulário ↔ assistente sem perder dados, tema claro/escuro |
| Ponta a ponta | O site no navegador, em celular e desktop | Fazer uma simulação do início ao fim pelo formulário e pelo assistente; imprimir, copiar, WhatsApp, e-mail; abrir um link compartilhado e ver tudo preenchido, com e sem CNPJ |
| Falha de serviço externo | O site continua útil quando um serviço cai | Ver tabela abaixo |
| Worker dos formulários | Código de servidor | Envio válido chega ao e-mail; token anti-robô inválido, ausente ou repetido é recusado; falha do e-mail devolve erro claro |
| Acessibilidade | Os dois temas | Contraste, teclado, leitor de tela, animação desligada |
| Desempenho e SEO | Páginas publicadas | Core Web Vitals no celular, títulos, sitemap, dados estruturados |
| Privacidade | A promessa de não coletar | Nenhuma requisição leva valores da simulação; a medição nunca recebe a parte depois do `#` nem o CNPJ; nenhum cookie antes do consentimento |
| Segurança | Dependências e código | Dependabot, CodeQL, varredura de segredos |

### Falhas de serviços externos

| Serviço | Falhas testadas | Comportamento esperado |
|---|---|---|
| BrasilAPI (CNPJ) | Fora do ar (erro 5xx), demora demais (tempo esgotado), limite de requisições (429), CNPJ não encontrado (404), CNPJ inválido, resposta em formato inesperado, sem internet | Mensagem clara ("não conseguimos consultar agora, preencha manualmente"), campos continuam editáveis, simulação funciona; nada do que já foi preenchido se perde |
| Worker / Email Routing | Fora do ar, anti-robô do Cloudflare indisponível | Formulário mostra erro e oferece o e-mail de contato como alternativa; o texto digitado não se perde |
| Medição (Cloudflare, Umami) | Bloqueada por bloqueador de anúncios ou fora do ar | Nada muda para o usuário |
| AdSense | Bloqueado ou fora do ar | Espaço do anúncio some sem a página pular |
| Banco oficial / WebAssembly | Falha ao baixar | Mensagem para tentar de novo; páginas de conteúdo continuam acessíveis |

Além dos testes simulados, um **teste agendado** consulta a BrasilAPI de verdade (com um CNPJ público de empresa) e avisa se ela mudou o formato da resposta.

Ferramentas de teste além do Vitest (navegador de testes para ponta a ponta, verificador de acessibilidade, auditoria de desempenho, ambiente de teste do Worker, simulador de API) são dependências novas e serão propostas para aprovação na change que precisar delas.

## Assistente com IA (futuro)

Um modelo de linguagem pequeno rodando no navegador é possível, mas tem limites que definem o desenho:

| Ponto | Situação |
|---|---|
| Como roda | WebGPU no navegador, com modelos de 0,5 a 1,5 bilhão de parâmetros (famílias Qwen, Gemma, Llama) |
| Download | Cerca de 300 MB a 1 GB na primeira vez; inviável como padrão em dados móveis |
| Aparelhos | Bom em desktop com Chrome/Edge; parte dos celulares não tem WebGPU ou memória suficiente |
| Qualidade | Modelos pequenos inventam respostas com facilidade; em assunto tributário isso é grave |
| Treinar | Ajuste fino (LoRA) é feito fora do site, em GPU, com perguntas e respostas revisadas; melhora o tom em português, mas não garante fatos |

Desenho proposto, em fases:

1. **Busca inteligente de perguntas frequentes:** um modelo de embeddings pequeno (dezenas de MB) encontra a resposta certa numa base de perguntas e respostas revisadas e nos guias. Roda em quase qualquer aparelho e não inventa nada.
2. **Assistente opcional com LLM:** quem tem aparelho compatível pode baixar o assistente. Ele responde só com base nos trechos encontrados na fase 1 e nos números do simulador, sempre citando a fonte.
3. **Ajuste fino**, se a fase 2 mostrar que o modelo base não fala bem o português do assunto.

## Princípios

- **Sem backend:** os valores digitados nunca saem do navegador. A única exceção de servidor é o Worker dos formulários, que só repassa a mensagem que a pessoa escreveu. A outra saída de dado é a consulta de CNPJ, que só acontece quando a pessoa clica e é avisada. Scripts de anúncio e medição só carregam conforme a política de cookies e nunca recebem os dados da simulação.
- **Sem dados pessoais:** medição só anônima e agregada; formulários pedem o mínimo e dizem por quanto tempo guardam.
- **Grátis:** hospedagem, segurança, formulários e medição em planos gratuitos.
- **Paridade:** para o regime novo, o resultado tem que bater com a API oficial para as mesmas entradas.
- **Transparência:** toda simulação mostra de onde vêm os dados, como foi calculada e a base legal.
- **Educativo:** é informação, não consultoria; o aviso aparece junto de todo resultado e nos termos de uso.
- **Mobile first:** fluxo em poucas etapas curtas, agrupando perguntas relacionadas; no computador, o formulário cabe numa folha só.
- **Acessibilidade:** contraste adequado nos dois temas, navegação por teclado, compatível com leitor de tela e animação desligável.
- **Anúncio não atrapalha:** anúncio nunca fica dentro do resultado nem colado em botões; o resultado aparece sem esperar anúncio carregar.

## Riscos

| Risco | Mitigação |
|---|---|
| Sistema atual sem fonte oficial única: ICMS tem 27 tabelas estaduais e ISS mais de 5.500 municípios | Começar com alíquotas médias por UF e por atividade, sempre editáveis pelo usuário e indicadas como premissa |
| Alíquotas de referência de CBS/IBS para 2027–2033 ainda não fixadas pelo Senado | Usar as estimativas oficiais publicadas, marcadas como estimativa, e trocar quando forem fixadas |
| AdSense recusar site com pouco conteúdo | Change 8 só pede aprovação depois de haver conteúdo original suficiente |
| Parallax pesar em celular simples ou piorar o SEO | Limite de camadas e elementos, desligado com `prefers-reduced-motion`, medido no Core Web Vitals |
| Estourar o limite grátis de um serviço (ver "Serviços gratuitos e seus limites") | Cache do Cloudflare na frente do GitHub Pages; escolher formulário e medição com limite folgado; revisar quando o tráfego crescer |
| Robôs enviando spam pelos formulários | Anti-robô obrigatório (Turnstile) e limite de requisições no Cloudflare |
| Aviso de "sem responsabilidade" não afasta toda responsabilidade legal | Termos revisados por advogado; cálculo transparente e conferido com a API oficial |

## Decisões (17/12/2026)

As perguntas em aberto do roadmap foram respondidas:

| Change | Pergunta | Decisão |
|---|---|---|
| 3 | Formulários e anti-robô | Cloudflare Worker + Turnstile + Email Routing, tudo no plano grátis |
| 5 | Medição anônima | Cloudflare Web Analytics (páginas, origem, aparelhos) + Umami Cloud (eventos de uso), ambos sem cookies |
| 7, 9 | O que entra na "melhor opção" | **Todos os impostos**: consumo (CBS/IBS e os atuais) + IRPJ, CSLL e INSS/pró-labore, incluindo fator R |
| 7 | Proporção B2B x consumidor final | O simulador **pergunta**, com opções simples ("quase tudo para empresas", "metade", "quase tudo para pessoas") |
| 6 | Alíquotas de CBS/IBS para 2027–2033 | **Estimativa oficial** do Ministério da Fazenda, marcada como estimativa, com fonte, e **editável** pelo usuário |
| 3–10 | Salvar e compartilhar | Salvar só no navegador da pessoa + **link** com os valores depois do `#` (parte que o navegador não envia a servidor) |
| 3–10 | O que vai no link | **Tudo o que foi preenchido, inclusive o CNPJ**, para quem recebe abrir a simulação pronta. Antes de compartilhar, a tela avisa que o link contém o CNPJ e os valores e oferece uma caixa "incluir CNPJ" (marcada por padrão) para tirar se quiser. Abrir o link não consulta a BrasilAPI de novo. A medição nunca registra a parte depois do `#` |
| 3, 7 | Ajudar quem não sabe o tipo do próprio CNPJ | Botão opcional "Preencher com meu CNPJ" via BrasilAPI + ajuda e opção "Não sei" em todo campo + glossário. A estrutura de ajuda entra na change 3; a consulta de CNPJ, na change 7 |
| 8 | Monetização inicial | **AdSense** + pesquisa de programas de afiliados (contabilidade online, emissores de nota, contas PJ) na change 8 |
| 7 | Os scripts V0049–V0051 da Receita cobrem o Simples? | **Em parte** (verificado no repositório): trazem o catálogo oficial de atividades, o anexo de cada uma com e sem fator R e as regras de IBS/CBS no Simples. **Não** trazem as faixas, alíquotas nominais, parcelas a deduzir e repartição dos anexos I–V da LC 123, que serão transcritas da própria lei, com fonte |
| 6 | O banco da Receita traz as alíquotas finais de 2027–2033? | **Não** (verificado): traz a alíquota de teste de 2026 e regras com vigência futura, mas não as alíquotas de referência definitivas, por isso a estimativa oficial acima |
| 2 | Domínio | Só `calculanf.com.br`, registrado em 18/12/2026; `calculadoranf.com.br` não será registrado |
| 2 | Marca no INPI | Busca por "CalculaNF" sem registro (18/12/2026): nome livre para usar; registro da marca fica para depois |
| 3 | Repositório público ou privado | **Público**, a partir da change 3 (GitHub Pages grátis e Actions sem limite de minutos) |

Novas perguntas que surgirem entram aqui antes da proposal da change correspondente.
