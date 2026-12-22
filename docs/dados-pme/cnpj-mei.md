# Dados para o simulador de pequenas empresas: CNPJ, MEI e anexos do Simples

Levantamento feito em 22/12/2026. **PENDENTE** marca o que não foi confirmado em fonte primária.

## 1. BrasilAPI: consulta de CNPJ

### 1.1 Endpoint e comportamento (testado com requisições reais em 22/12/2026)

| Item | Valor | Como foi confirmado |
| --- | --- | --- |
| URL | `GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}` | Chamada real |
| Formato aceito | 14 caracteres, com ou sem máscara. Aceita letras (CNPJ alfanumérico). Na documentação, o padrão é `^[0-9A-Z]{12}[0-9]{2}$` ou o formato mascarado `XX.XXX.XXX/XXXX-DV` | [cnpj.json da documentação](https://github.com/BrasilAPI/BrasilAPI/blob/main/pages/docs/doc/cnpj.json). Chamada real com `12ABC34501DE35` e com a versão em minúsculas: as duas deram 404 "não encontrado" (formato aceito) |
| CORS | `access-control-allow-origin: *` no GET (200 e 404). O preflight `OPTIONS` responde 204 | `curl -sI -H "Origin: https://calculanf.com.br" .../00000000000191`. No código, `app.js` usa `cors({ origin: '*', ... optionsSuccessStatus: 204 })` ([app.js](https://github.com/BrasilAPI/BrasilAPI/blob/main/app.js)) |
| Fonte dos dados | API Minha Receita (`https://minhareceita.org/{cnpj}`), que usa os dados abertos do CNPJ da Receita. O tempo limite é de 5 s | [services/cnpj.js](https://github.com/BrasilAPI/BrasilAPI/blob/main/services/cnpj.js) |
| Cache | Cache de CDN de 86400 s, configuração padrão do `app.js`. A resposta real veio com `x-vercel-cache: HIT` e `Age: 40093`, então o dado pode ter até cerca de 1 dia de atraso | Cabeçalhos reais e [app.js](https://github.com/BrasilAPI/BrasilAPI/blob/main/app.js) |
| Limite de uso | **PENDENTE**: não há limite numérico documentado nem resposta 429 documentada. O README pede uso de "pessoa real": "O volume de consultas deve ter a natureza de uma pessoa real requisitando um determinado dado." | [README, Termos de Uso](https://github.com/BrasilAPI/BrasilAPI#termos-de-uso) |

### 1.2 Códigos de resposta

| Situação | HTTP | Corpo real ou documentado |
| --- | --- | --- |
| Encontrado | 200 | JSON da empresa (seção 1.3) |
| DV inválido ou formato errado (`00000000000192`, `123`, `11111111111111`) | 400 | `{"message":"CNPJ 00.000.000/0001-92 inválido.","type":"bad_request","name":"BadRequestError"}` |
| DV válido, mas CNPJ inexistente (`99999999000191`) | 404 | `{"message":"CNPJ 99.999.999/0001-91 não encontrado.","type":"not_found","name":"NotFoundError"}` |
| Minha Receita fora do ar ou acima de 5 s | 503 | `type: "service_unavailable"`, enviado com `Cache-Control: no-store` (documentado) |
| Excesso de requisições | **PENDENTE** | Não há 429 documentado. O bloqueio, se houver, provavelmente vem do Cloudflare, mas isso não foi confirmado |

### 1.3 Formato real da resposta (CNPJ 00000000000191, Banco do Brasil)

Campos que vamos **usar**:

| Campo | Tipo | Valor real (BB) | Observação (da documentação) |
| --- | --- | --- | --- |
| `cnpj` | string | `"00000000000191"` | |
| `razao_social` | string | `"BANCO DO BRASIL SA"` | Nome da empresa. Não é dado pessoal, exceto no empresário individual ou MEI, em que costuma conter o nome da pessoa. **Recomenda-se não exibir nem guardar** |
| `opcao_pelo_simples` | boolean \| null | `false` | true = SIM, false = NÃO, null = OUTROS |
| `data_opcao_pelo_simples` | string (AAAA-MM-DD) \| null | `"2007-07-01"` | |
| `data_exclusao_do_simples` | string \| null | `"2007-07-01"` | |
| `opcao_pelo_mei` | boolean \| null | `false` | true = SIM, false = NÃO, null = OUTROS |
| `data_opcao_pelo_mei` | string \| null | `"2009-07-01"` | |
| `data_exclusao_do_mei` | string \| null | `"2009-07-01"` | |
| `cnae_fiscal` | number (7 dígitos, sem máscara) | `6422100` | CNAE principal |
| `cnae_fiscal_descricao` | string | `"Bancos múltiplos, com carteira comercial"` | |
| `cnaes_secundarios` | array de `{codigo: number, descricao: string}` | `[{"codigo":6499999,...}]` | |
| `natureza_juridica` | string | `"Sociedade de Economia Mista"` | |
| `codigo_natureza_juridica` | number | `2038` | Ex.: 2135 = Empresário (Individual) |
| `porte` | string \| null | `"DEMAIS"` | Valores: "NÃO INFORMADO", "MICRO EMPRESA", "EMPRESA DE PEQUENO PORTE", "DEMAIS" |
| `codigo_porte` | number | `5` | 0, 1, 3 ou 5 |
| `municipio` | string | `"BRASILIA"` | |
| `uf` | string | `"DF"` | |
| `codigo_municipio_ibge` | number | `5300108` | |
| `codigo_municipio` | number | `9701` | Código do município no padrão da Receita (SIAFI), diferente do IBGE |
| `situacao_cadastral` | number | `2` | 1 NULA, 2 ATIVA, 3 SUSPENSA, 4 INAPTA, 8 BAIXADA |
| `descricao_situacao_cadastral` | string | `"ATIVA"` | |
| `data_inicio_atividade` | string | `"1966-08-01"` | |
| `regime_tributario` | array \| null de `{ano: number, cnpj_da_scp: string\|null, forma_de_tributacao: string, quantidade_de_escrituracoes: number}` | 2016 a 2024: `"LUCRO REAL"` | Vem da escrituração (ECF). Numa ME baixada de teste (12345678000195) veio `[]`, o que é esperado, porque optante do Simples não entrega ECF |

Achados importantes do teste:

- Para o BB, `opcao_pelo_simples` é `false`, mas as datas de opção e de exclusão vêm preenchidas e iguais. **Use o booleano para decidir, não as datas.**
- A ME de teste veio com `opcao_pelo_simples: false` e datas de opção e exclusão (2010-08-07 / 2013-06-17). As datas mostram o histórico, não a situação atual.

Campos **pessoais ou de contato, a descartar** (só os nomes; os valores não foram copiados):

| Campo | Conteúdo |
| --- | --- |
| `qsa` | array de sócios com `nome_socio`, `cnpj_cpf_do_socio`, `faixa_etaria`, `codigo_faixa_etaria`, `qualificacao_socio`, `codigo_qualificacao_socio`, `data_entrada_sociedade`, `identificador_de_socio`, `pais`, `codigo_pais`, `cpf_representante_legal`, `nome_representante_legal`, `qualificacao_representante_legal`, `codigo_qualificacao_representante_legal` |
| Endereço | `cep`, `descricao_tipo_de_logradouro`, `logradouro`, `numero`, `complemento`, `bairro`, `nome_cidade_no_exterior`, `pais`, `codigo_pais` |
| Contato | `ddd_telefone_1`, `ddd_telefone_2`, `ddd_fax`, `email` |
| Outros sem uso | `nome_fantasia`, `capital_social`, `qualificacao_do_responsavel`, `situacao_especial`, `data_situacao_especial`, `motivo_situacao_cadastral`, `descricao_motivo_situacao_cadastral`, `data_situacao_cadastral`, `ente_federativo_responsavel`, `identificador_matriz_filial`, `descricao_identificador_matriz_filial` |

## 2. Dígito verificador do CNPJ (numérico e alfanumérico)

### 2.1 Base legal e formato

| Item | Valor | Norma | Link | Citação literal |
| --- | --- | --- | --- | --- |
| Formato alfanumérico | 14 posições. As 12 primeiras (raiz de 8 + ordem de 4) podem ter 0 a 9 e A a Z maiúsculas. Os 2 DVs são sempre numéricos | IN RFB 2.119/2022, art. 2º, parágrafo único, e Anexo XV, incluídos pela IN RFB 2.229/2024, art. 2º | Texto: [lex.com.br (espelho)](https://www.lex.com.br/instrucao-normativa-rfb-no-2-229-de-15-de-outubro-de-2024/). Link oficial em normas.receita.fazenda.gov.br: **PENDENTE** (a página é dinâmica e não carregou) | "O CNPJ adotará o formato alfanumérico composto por quatorze posições, conforme disposto no Anexo XV, com previsão de implementação a partir de julho de 2026." |
| Composição (FAQ oficial) | `AA.AAA.AAA/AAAA-DV` | FAQ da Receita, pergunta 2 | [Perguntas e respostas: CNPJ alfanumérico (PDF)](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/cnpj/cnpj-alfanumerico.pdf) | "A - Alfanumérico. Poderá ser numerais de 0 a 9 e letras maiúsculas de A até Z. DV - Dígito Verificador utilizando o cálculo pelo módulo 11" |
| Início | A partir de julho de 2026, só para novas inscrições | FAQ, perguntas 4 e 26 | Mesmo PDF | "o cronograma para implementação do CNPJ alfanumérico será julho de 2026" |
| CNPJ antigos | Continuam válidos e os dois formatos coexistem | FAQ, perguntas 6, 7 e 15 | Mesmo PDF | "Os atuais números permanecerão válidos assim como os seus dígitos verificadores." |
| Vigência da IN 2.229/2024 | 10 dias após a publicação no DOU de 16/10/2024 | IN RFB 2.229/2024, art. 3º | Espelho acima | "Esta Instrução Normativa entrará em vigor 10 (dez) dias após sua publicação no Diário Oficial da União." |

### 2.2 Algoritmo (vale para os dois formatos)

| Passo | Regra | Fonte |
| --- | --- | --- |
| 1 | Remover a máscara (`.`, `/`, `-`). Sobram 14 caracteres: 12 em `[0-9A-Z]` e 2 em `[0-9]` | Código oficial do Serpro, regex `^([A-Z\d]){12}(\d){2}$` |
| 2 | Valor de cada caractere = código ASCII − 48. Os dígitos valem 0 a 9; A vale 17 e Z vale 42 | FAQ, pergunta 14: "Tomemos a letra "A" cujo decimal correspondente, no código ASCII, é 65. Subtraindo 48 temos o valor 17" |
| 3 | DV1: pesos 5,4,3,2,9,8,7,6,5,4,3,2 sobre os 12 primeiros caracteres. Resto = soma mod 11. DV1 = 0 se resto < 2, senão 11 − resto | Serpro `cnpj.ts`: `const dv1 = somatorioDV1 % 11 < 2 ? 0 : 11 - (somatorioDV1 % 11);` |
| 4 | DV2: pesos 6,5,4,3,2,9,8,7,6,5,4,3,2 sobre os 12 caracteres seguidos do DV1. Mesma regra do resto | Serpro `cnpj.ts`: `pesosDV = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]` |
| 5 | Rejeitar `00000000000000` | Serpro `cnpj.ts`: `cnpjZerado` |
| Exemplo oficial | `12.ABC.345/01DE` → soma 459, resto 8, DV1 = 3. Depois soma 424, resto 6, DV2 = 5. Resultado: **12.ABC.345/01DE-35** | FAQ, pergunta 14 |

- Código oficial: Serpro, em Java, Python e TypeScript: [cnpj-alfanumerico.zip](https://www.serpro.gov.br/menu/noticias/videos/cnpj-alfanumerico.zip), citado na [notícia do Serpro](https://serpro.gov.br/menu/noticias/noticias-2024/cnpj-alfanumerico).
- Conferência local: a implementação acima reproduz `00000000000191` (BB) e `12ABC34501DE35` (exemplo da FAQ).

Observações:

- O validador do Serpro só aceita letras **maiúsculas** (`regexCNPJ` não tem a flag `i`). A BrasilAPI aceitou minúsculas. Sugestão: converter para maiúsculas antes de validar.
- O FAQ diz que o sufixo 0001 não identifica mais a matriz de forma permanente (pergunta 25).

## 3. MEI

### 3.1 Limites e condições

| Item | Valor | Vigência | Norma e artigo | Link | Citação literal |
| --- | --- | --- | --- | --- | --- |
| Receita bruta anual | **R$ 81.000,00** | Até 31/12/2026 (redação da LC 188/2021) | LC 123/2006, art. 18-A, § 1º | [LC 123/2006 compilada](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm) | "quem tenha auferido receita bruta, no ano-calendário anterior, de até R$ 81.000,00" |
| Receita bruta anual | **R$ 110.000,00** | Ano-calendário 2027 | LC 238/2026, art. 2º | [LC 238/2026](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm) | "Para o ano-calendário de 2027, o limite de receita bruta anual previsto no art. 18-A, § 1º, da Lei Complementar nº 123, [...] será de R$ 110.000,00 (cento e dez mil reais)." |
| Início de atividade em 2027 | R$ 9.166,67 × meses entre o início e o fim do ano (fração conta como mês inteiro) | 2027 | LC 238/2026, art. 2º, parágrafo único | Idem | "será de R$ 9.166,67 (nove mil, cento e sessenta e seis reais e sessenta e sete centavos) multiplicados pelo número de meses" |
| Receita bruta anual | **R$ 140.000,00** | A partir de 01/01/2028 | LC 123/2006, art. 18-A, § 1º, na redação da LC 238/2026, art. 1º, com efeitos pelo art. 10, I | Idem | "considera-se MEI quem tenha auferido receita bruta, no ano-calendário anterior, de até R$ 140.000,00 (cento e quarenta mil reais)" |
| Início de atividade a partir de 2028 | R$ 11.666,67 × meses | A partir de 01/01/2028 | LC 123/2006, art. 18-A, § 2º (LC 238/2026) | Idem | "R$ 11.666,67 (onze mil, seiscentos e sessenta e seis reais e sessenta e sete centavos)". Citação literal completa do § 2º: **PENDENTE** |
| Condição das ampliações | Dependem de a renúncia constar na LOA de 2027 a 2029 | | LC 238/2026, art. 3º | Idem | "a ampliação dos limites de receita bruta anual prevista nesta Lei Complementar fica condicionada à consideração da respectiva renúncia de receita na lei orçamentária anual dos exercícios de 2027 a 2029." Se a LOA 2027 contempla a renúncia: **PENDENTE** |
| Datas de efeito | § 1º e § 2º do art. 18-A a partir de 01/01/2028. Demais dispositivos a partir de 01/01/2027 | | LC 238/2026, art. 10 | Idem | "I - 1º de janeiro de 2028, quanto às alterações promovidas no art. 18-A, §§ 1º e 2º [...]; e II - 1º de janeiro de 2027, quanto aos demais dispositivos." |
| Excesso de até 20% | Exclusão a partir de 1º de janeiro do ano seguinte. Acima de 20%, a exclusão retroage a 1º de janeiro do ano do excesso | Vigente | LC 123/2006, art. 18-A, § 7º, III, "a" e "b" | LC 123 compilada | "na hipótese de não ter ultrapassado o referido limite em mais de 20% (vinte por cento)" |
| Empregados | **1** empregado, com 1 salário mínimo ou o piso da categoria | Até 31/12/2026 | LC 123/2006, art. 18-C, caput (redação da LC 155/2016) | LC 123 compilada | Redação original: "poderá se enquadrar como MEI o empresário individual que possua um único empregado". Citação literal completa da redação atual: **PENDENTE** (a página compilada só foi lida em resumo) |
| Empregados | **Até 2** empregados, com 1 salário mínimo ou o piso da categoria | A partir de 01/01/2027 (art. 10, II) | LC 123/2006, art. 18-C, caput (LC 238/2026, art. 1º) | [LC 238/2026](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm) | "poderá enquadrar-se como MEI o empresário individual ou o empreendedor que exerça as atividades de industrialização, comercialização e prestação de serviços no âmbito rural que possua até 2 (dois) empregados que recebam exclusivamente 1 (um) salário mínimo ou o piso salarial da categoria profissional." |
| Sócio | **Não pode ter sócio.** O MEI é empresário individual (art. 18-A, § 1º) e não pode participar de outra empresa | Vigente | LC 123/2006, art. 18-A, § 1º, e § 4º, III | LC 123 compilada | § 4º, III: não pode optar o MEI "que participe de outra empresa como titular, sócio ou administrador". A LC 238/2026 não mudou isso no trecho lido |
| Outras vedações | Mais de um estabelecimento (§ 4º, II). Constituição como startup (§ 4º, V, incluído pela LC 167/2019) | Vigente | LC 123/2006, art. 18-A, § 4º | LC 123 compilada | Citação literal: **PENDENTE** (lido em resumo) |
| Quem define as atividades | O CGSN | Vigente | LC 123/2006, art. 18-A, § 4º-B | LC 123 compilada | "O CGSN determinará as atividades autorizadas a optar pela sistemática de recolhimento" |

### 3.2 Atividades permitidas: Anexo XI da Resolução CGSN 140/2018

| Item | Valor |
| --- | --- |
| Base | Resolução CGSN 140/2018, arts. 100 e 101, § 1º, I, e § 2º, e Anexo XI ("Ocupações Permitidas ao MEI - Tabelas A e B") |
| Arquivo oficial | [Anexo_XI.pdf (Receita, portal do Simples Nacional)](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Anexo_XI.pdf). PDF de 43 páginas, `Last-Modified: 06/03/2026` |
| Colunas | OCUPAÇÃO, CNAE (máscara `0000-0/00`), DESCRIÇÃO SUBCLASSE CNAE, ISS (S/N), ICMS (S/N) |
| Tabela A | Ocupações em geral |
| Tabela B | Transportador autônomo de carga (CNAE 4930-2/01, 4930-2/02, 4930-2/03 e 4930-2/04) |
| Tamanho | 471 linhas com CNAE e 351 CNAEs distintos (contagem pela extração de texto. Uma ocupação pode ter mais de um CNAE e vice-versa) |
| Legível por máquina? | **Não há CSV ou planilha oficial.** Só o PDF, que tem texto e pode ser extraído, mas com quebras de linha nas células. O [Portal do Empreendedor](https://www.gov.br/empresas-e-negocios/pt-br/empreendedor/quero-ser-mei/atividades-permitidas) tem tabelas HTML por letra, com só OCUPAÇÃO e CNAE |
| Exemplo de linhas | "AÇOUGUEIRO(A) INDEPENDENTE · 4722-9/01 · COMÉRCIO VAREJISTA DE CARNES - AÇOUGUES · ISS N · ICMS S"; "AGENTE DE VIAGENS INDEPENDENTE · 7911-2/00 · AGÊNCIAS DE VIAGENS · ISS S · ICMS N" |
| Mudanças pela LC 238/2026 | A nova redação do art. 18-A, § 1º, lista atividades ("ou o empreendedor que exerça:"). A lista não foi lida, e não se sabe se o PDF de 06/03/2026 já reflete alguma mudança: **PENDENTE** |
| Resolução CGSN que atualize o Anexo XI em 2026 | **PENDENTE** (não verificado) |

## 4. CNAE e anexo do Simples Nacional

| Item | Situação | Fonte |
| --- | --- | --- |
| Tabela oficial "CNAE → anexo I a V" | **Não existe tabela oficial** que ligue CNAE a anexo de tributação. O anexo depende da natureza da receita (revenda, industrialização, serviço do art. 18, § 5º-B a § 5º-I da LC 123, fator r) e não do CNAE. Nenhuma fonte primária foi encontrada | Busca em receita.fazenda.gov.br e gov.br sem resultado. Arquivos `Anexo_VI.pdf` e `Anexo_VII.pdf` não existem no mesmo diretório do Anexo XI (HTTP 404) |
| Anexo VI da Res. CGSN 140/2018 | Lista de CNAE **impeditivos** ao Simples, e não de anexo de tributação | Res. CGSN 140/2018, art. 8º, § 1º: "O Anexo VI relaciona códigos da CNAE correspondentes a atividades impeditivas do ingresso no Simples Nacional." ([espelho LegisWeb](https://www.legisweb.com.br/legislacao/?id=360430)) |
| Anexo VII da Res. CGSN 140/2018 | CNAE **ambíguos**, que abrangem atividade impeditiva e permitida | Art. 8º, § 2º: "os que abrangem concomitantemente atividade impeditiva e permitida ao ingresso no Simples Nacional" |
| Download legível por máquina dos Anexos VI e VII | **PENDENTE**. Só o texto da resolução, em página dinâmica de normas.receita.fazenda.gov.br ou em espelhos. Não há CSV oficial localizado | |
| Contexto: banco da calculadora oficial | A tabela `ATIVIDADE_SIMPLES_NACIONAL` tem 15 linhas com vigência desde 2027-01-01. A chave é o **tipo de receita** (`ATSN_CATIVSN`, ex.: "01" revenda de mercadorias → anexo I), não o CNAE. Colunas: `ATSN_ANEXO_SEM_FATOR_R`, `ATSN_ANEXO_COM_FATOR_R`, `ATSN_IN_ISS_NO_SIMPLES` e outras. Serve para escolher o anexo pelo tipo de receita, mas não para deduzi-lo do CNAE | `data/calculadora.db` local |

## 5. Resumo do que ficou PENDENTE

| Tema | O que falta |
| --- | --- |
| BrasilAPI | Limite numérico de requisições e resposta exata em caso de excesso (sem 429 documentado) |
| IN RFB 2.229/2024 | Link oficial (normas.receita.fazenda.gov.br) e texto do Anexo XV. Foi usado espelho e o FAQ oficial |
| LC 123, art. 18-C atual e art. 18-A, § 4º, incisos II e V | Citação literal completa (lida só em resumo) |
| LC 238/2026 | Texto literal completo do § 2º do art. 18-A. Lista de atividades do novo § 1º. Se a LOA 2027 contempla a renúncia (condição do art. 3º) |
| Anexo XI | Se houve resolução CGSN posterior a 06/03/2026 ou ajuste pela LC 238/2026 |
| CNAE × anexo | Não há tabela oficial. Anexos VI e VII sem versão legível por máquina localizada |
