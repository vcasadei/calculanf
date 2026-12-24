# Dados oficiais da Receita

O motor de cálculo usa o mesmo banco SQLite da API oficial da Receita Federal
([calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular)).
O CalculaNF não edita esses dados: monta o banco a partir dos scripts SQL do
repositório da Receita, num commit fixo, e o navegador só lê o arquivo.

## Origem

| Item | Valor |
|---|---|
| Repositório | `ReceitaFederal/calculadora-rtc-regime-regular` (licença MIT) |
| Commit usado | campo `commit` de [`data-source.json`](../data-source.json) |
| Scripts | `flyway/sql/criacao` (callbacks e baseline) e `flyway/sql/manutencao` (`V*.sql`) |

## Montar o banco localmente

```powershell
npm run data:build
```

Também aceita outro commit da Receita: `npm run data:build -- <commit>`.

Requisitos: Node 26 e git. Java não é necessário.

## Ordem e regras da montagem

| Passo | Script | Transação |
|---|---|---|
| 1 | `criacao/beforeMigrate.sql` | não (tem `PRAGMA foreign_keys`) |
| 2 | `criacao/B*.sql` (baseline) | não (tem `PRAGMA foreign_keys`) |
| 3 | `manutencao/V*.sql`, em ordem numérica | sim, uma por script |
| 4 | `criacao/afterMigrate.sql` | não (tem `PRAGMA foreign_keys`) |

- Imita o Flyway: cada script roda na própria transação, exceto os que mudam
  `PRAGMA foreign_keys`, que o SQLite ignora dentro de transação. Sem isso, o
  `V0011` falha, porque usa `PRAGMA defer_foreign_keys`.
- No fim, `PRAGMA integrity_check` e `PRAGMA foreign_key_check` precisam passar.
- Se qualquer script falhar, a montagem para com a mensagem
  `Falha ao aplicar <script>: <erro>` e nenhum banco é gravado.
- Se faltar a pasta `flyway/sql`, um callback ou o baseline, a mensagem traz o
  caminho que faltou.

## Arquivos gerados

Ficam em `data/`, que não vai para o git.

| Arquivo | Conteúdo |
|---|---|
| `calculadora.db` | Banco SQLite (cerca de 5,5 MB; 0,77 MB com brotli) |
| `version.json` | `upstreamRepository`, `upstreamCommit`, `versaoBaseDado` (último `VRBD_VERSAO_BASE_DADO`), `buildDate`, `sha256` |

Dois bancos montados do mesmo commit não são idênticos byte a byte: alguns
scripts da Receita gravam `datetime('now')` na tabela `VERSAO_BASE_DADO`.

## Respostas de referência da API oficial

O workflow [`references.yml`](../.github/workflows/references.yml) gera, para um
commit da Receita, as respostas que o motor do CalculaNF precisa reproduzir. Ele
roda dentro do CI em todo pull request e push na `main`, à mão (Actions → References
→ Run workflow, só depois de estar na `main`) e dentro da atualização automática.

| Passo | O que faz |
|---|---|
| 1 | Baixa o repositório da Receita no commit e instala Java 25 |
| 2 | Monta o banco com o Flyway oficial (`./mvnw flyway:migrate`) |
| 3 | Compila a API (`./mvnw -DskipTests package`) |
| 4 | Monta o banco com `npm run data:build` e compara os dois (`scripts/compare-dbs.ts`): qualquer diferença, fora as datas de montagem em `VERSAO_BASE_DADO`, falha o job |
| 5 | Sobe a API com o perfil `offline`, em inglês e UTC, e espera ela responder (até 120 s) |
| 6 | Envia cada JSON de `src/test/resources/entradas` (menos a pasta `xml`) e de `tests/parity/fixtures` para `POST /calculadora/regime-geral` |
| 7 | Consulta os dados abertos listados em [`tests/parity/dados-abertos.json`](../tests/parity/dados-abertos.json) |
| 8 | Publica como artefato do run: `references.zip`, os dois bancos e `version.json` |

- A API não exige login (`permitAll`) e sobe em cerca de 10 s.
- Cada referência guarda `request`, `upstreamCommit`, `status`, os cabeçalhos com
  dados (`x-calc-app-version`, `x-calc-db-version`, `x-warning-dados-simulados`),
  `body` e, nas de `regime-geral`, `input` (o JSON enviado). Com o `input`, a
  suíte de paridade roda sem precisar do repositório da Receita.
- **A API oficial varia em algumas entradas.** Ela processa itens e tributos em
  paralelo, então uma entrada com vários erros pode receber um erro diferente a
  cada chamada. Por isso cada entrada é enviada 5 vezes; se aparecer mais de uma
  resposta, mais 20 vezes. As respostas diferentes ficam em `alternatives`.
- A ordem dos erros de validação (`Um ou mais campos são inválidos - [...]`)
  também varia e não conta na comparação.
- Respostas 404 nas consultas de alíquotas de 2027 em diante são esperadas: o
  banco só tem as alíquotas de teste de 2026.
- Uma resposta 5xx em qualquer entrada falha o job.

### Gerar localmente (opcional, precisa de Java 25)

```powershell
cd <checkout-da-receita>
mkdir calculadora\db
.\mvnw.cmd flyway:migrate "-Dflyway.configFiles=flyway\flyway-pro.conf"
.\mvnw.cmd -DskipTests package
java -Duser.language=en -Duser.country=US -Dspring.profiles.active=offline -jar target\api-regime-geral.jar
```

Em outro terminal, na pasta do CalculaNF:

```powershell
node scripts/generate-references.ts http://localhost:8080/api <checkout-da-receita> <commit> references
```

## Entradas extras do CalculaNF (`tests/parity/fixtures`)

As entradas de teste da Receita não passam por todos os caminhos do cálculo. As
entradas abaixo também vão para a API oficial, e o motor precisa responder igual a ela.

| Pasta | Por quê |
|---|---|
| `componentes/` | A base de cálculo a partir dos componentes da NF-e (`gComponentesBC`) não aparece em nenhuma entrada da Receita: base omitida, igual, divergente, negativa, NFC-e, tipo de documento inválido, Imposto Seletivo e 2033 |
| `entrada/` | Mensagens de validação de campos (obrigatórios, limites, dígitos, alíquotas nominais, componentes, compra governamental) |
| `json/` | Erros de leitura do JSON (tipos errados, enum, datas) e conversões aceitas (número em texto, campo desconhecido, data de emissão no lugar do fato gerador, município sem UF) |
| `calculo/` | Alíquotas nominais, compras governamentais em 2026 e 2033, itens fora de ordem, redução e vários anos |
| `classificacoes/2026`, `classificacoes/2027` | Uma entrada por classificação tributária válida na data, gerada por `node scripts/generate-fixtures.ts` a partir do banco, com um tipo de documento, NCM ou NBS e CST que a classificação aceita. Cobre monofasia, alíquotas fixas e setoriais, reduções, diferimento e as classificações ainda sem tratamento. Rodar de novo quando a Receita incluir classificações |

## Paridade

`npm test` inclui `tests/parity/parity.test.ts`, que roda o motor em todas as
referências de `regime-geral` e compara status, cabeçalhos de dados e corpo, campo a
campo e na ordem. Só o `timestamp` dos erros e a ordem das violações de validação
ficam de fora. Uma diferença falha o teste e mostra a entrada, o caminho do campo e os
dois valores, por exemplo:

```text
receita/calculoscorretos/varios_itens/Teste_Varios_Itens.json:
body.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS: "999.99" != "20.77"
```

A suíte usa `data/calculadora.db` e `data/references/` (ou as variáveis
`CALCULANF_DB` e `CALCULANF_REFERENCES`). Sem esses arquivos ela é pulada.
No CI, o job `parity` de [`ci.yml`](../.github/workflows/ci.yml) baixa o banco e as
referências que o job `references` acabou de gerar e roda `npm run test:coverage`:
qualquer diferença, ou cobertura abaixo de 90% de linhas e ramos em `src/engine` e
`src/data`, bloqueia o pull request. Para
conferir fora do Vitest:

```powershell
node scripts/check-parity.ts data/references
```

## Atualização automática de dados

O workflow [`refresh.yml`](../.github/workflows/refresh.yml) roda todo dia às 06:00 UTC
(03:00 de Brasília) e também pode ser disparado manualmente. Ele faz o seguinte:

| Job | O que faz |
|---|---|
| `resolve` | Lê o commit mais recente da `main` do upstream (`ReceitaFederal/calculadora-rtc-regime-regular`), ou o commit informado |
| `check-existing` | Para sem fazer nada se a release `data-<commit>` já existe |
| `build-and-test` | Chama [`references.yml`](../.github/workflows/references.yml): monta o banco, sobe a API oficial e gera as respostas |
| `parity` | Roda o motor em todas as respostas (`check-parity.ts`, relatório salvo como artefato `parity-<commit>`) e a suíte completa com cobertura |
| `release` | Só se tudo passou: cria a release `data-<commit>` com `calculadora.db.zip`, `version.json`, `references.zip` e `licenses.zip` |
| `notify` | Abre ou fecha as issues de aviso, conforme a tabela abaixo |

Permissões: só `release` tem `contents: write` e só `notify` tem `issues: write`.

### Quando você é avisado

| Situação | O que acontece |
|---|---|
| Upstream sem commit novo | Nada (a execução termina em segundos) |
| Commit novo, paridade ok, nenhum arquivo portado mudou | Publica a release e fecha as issues de aviso abertas, com um comentário |
| Commit novo, paridade ok, mas arquivos Java portados mudaram | Publica e abre uma issue pedindo para conferir se o porte precisa de ajuste |
| Falha em referências, paridade ou publicação | Nada é publicado, a execução fica vermelha e abre uma issue com o que falhou |
| Nova falha no mesmo commit | Nada novo: já existe issue aberta para ele (um e-mail por commit) |

A issue tem o label `atualizacao-receita` e é atribuída ao dono do repositório. O texto
(gerado por [`scripts/lib/notify-owner.ts`](../scripts/lib/notify-owner.ts)) diz:

- o commit;
- o que foi e o que não foi publicado;
- as fixtures e os campos que falharam;
- os arquivos Java portados que mudaram desde a última release (cruzados com
  [`scripts/ported-files.json`](../scripts/ported-files.json));
- o que decidir.

Para testar sem esperar a Receita, rode o workflow à mão com:

- um commit antigo do upstream;
- `simulate_parity_failure` marcado.

Uma resposta oficial é alterada antes da paridade, então nada é publicado e a issue é aberta.
Feche essa issue depois do teste.

### Receber os e-mails

O GitHub manda e-mail das issues atribuídas a você. Em **Settings → Notifications**:

1. Em **Default notifications email**, confira o endereço que deve receber.
2. Em **Subscriptions → Participating, @mentions and custom**, deixe **Email** marcado.

### Buscar dados localmente

```powershell
npm run data:fetch
```

Baixa a release `data-*` mais recente e extrai `calculadora.db`, `version.json`,
`references/` e `LICENSES/` em `data/`. Também aceita um commit:
`npm run data:fetch -- <commit>`.

## Banco no próprio site

O navegador não consegue ler o `calculadora.db.zip` das releases do GitHub. Por isso, o job `pages` do CI publica o banco junto com o site.

| Passo | O que faz |
| --- | --- |
| 1 | Acha a release `data-*` mais recente |
| 2 | Descompacta `calculadora.db` em `dist/dados/<tag>/`, junto com `version.json` e o `sql-wasm.wasm` do sql.js |
| 3 | Gera `municipios.json` (código IBGE, nome e UF de cada município em vigor, cerca de 55 KB comprimido) do mesmo banco, para a Continha reconhecer cidades |
| 4 | Grava `dist/dados/atual.json` com a versão e os quatro caminhos |

| No navegador | O que acontece |
| --- | --- |
| Primeira visita | Lê `/dados/atual.json`, baixa o banco e o runtime (cerca de 2 MB comprimidos) e guarda os dois no Cache Storage, com o nome da versão |
| Visitas seguintes | Usa o cache, sem baixar nada |
| Versão nova | Baixa a nova e apaga o cache das antigas (`src/data/loader.ts`) |

## Licenças

O repositório da Receita é MIT ("Copyright (c) 2026 Receita Federal do Brasil"). O aviso
dele, e o de cada biblioteca que vai junto com o site, fica em [`LICENSES/`](../LICENSES/README.md):

- sql.js (MIT);
- SQLite (domínio público);
- bigdecimal.js (GPL-2.0 com Classpath Exception).

O workflow de referências empacota essa pasta como `licenses.zip` junto com o banco, e a
release de dados vai carregar o mesmo arquivo. O teste `scripts/lib/licenses.test.ts`
falha quando uma dependência de produção não tem aviso, ou quando o aviso difere do pacote
instalado. A página de licenças do site chega com a mudança `add-site-shell`.
