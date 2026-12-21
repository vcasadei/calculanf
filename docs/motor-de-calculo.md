# Motor de cálculo

O motor de cálculo faz no navegador o mesmo que o `POST /api/calculadora/regime-geral`
da API oficial da Receita Federal. Ele devolve o mesmo status, o mesmo corpo JSON
(na mesma ordem de campos) e os mesmos cabeçalhos de dados. Não usa rede: tudo vem do
banco oficial carregado na memória.

O código fica em `src/data/` (acesso ao banco) e `src/engine/` (cálculo). Cada arquivo
diz no cabeçalho, em `Ports:`, quais arquivos Java da Receita ele reproduz. A lista
completa está em [`scripts/ported-files.json`](../scripts/ported-files.json)
(atualizar com `npm run ported:update`).

## Uso

```ts
import initSqlJs from 'sql.js';
import { carregarDados } from './src/data/loader.ts';
import { createEngine } from './src/engine/index.ts';

const dados = await carregarDados({
  versao: 'data-0d4b073da96d',
  urlBanco: '/dados/calculadora.db',
  urlRuntime: '/dados/sql-wasm.wasm',
});
const sqlJs = await initSqlJs({ wasmBinary: dados.runtime });
const versao = await (await fetch('/dados/version.json')).json();
const motor = createEngine({ sqlJs, database: dados.banco, versao });

const resposta = motor.calcularRegimeGeral({
  id: '1', versao: '0.0.1', dhFatoGerador: '2026-06-01T10:00:00-03:00',
  municipio: 3550308, uf: 'SP',
  itens: [{ numero: 1, ncm: '10063011', cst: '000', cClassTrib: '000001', baseCalculo: 100, quantidade: 1, unidade: 'KG' }],
});
// resposta.status === 200; resposta.body é o ROC, igual ao da API oficial
```

## Camada de dados (`src/data/`)

### `abrirBanco(sqlJs, bytes)` — `src/data/db.ts`

Abre o banco somente para leitura (`PRAGMA query_only = ON`).

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `sqlJs` | `SqlJsStatic` | Módulo sql.js já iniciado |
| `bytes` | `Uint8Array` | Arquivo `calculadora.db` |

Retorna `BancoDados`:

| Função | Retorno | Descrição |
|---|---|---|
| `selecionar(sql, parametros?)` | `Linha[]` | Todas as linhas de um `SELECT` ou `WITH`; parâmetros no formato `:nome` |
| `selecionarUm(sql, parametros?)` | `Linha \| null` | Primeira linha, ou `null` |
| `fechar()` | `void` | Libera a memória |

Erros: `EscritaNaoPermitidaError` para qualquer comando que não seja leitura
(`INSERT`, `UPDATE`, `DELETE`, `DROP`...). Uma escrita escondida num `WITH` é barrada
pelo próprio SQLite. Em todos os casos os dados não mudam.

Datas são texto `AAAA-MM-DD`, como a API oficial grava.

### Consultas — `src/data/lookups/repositorios.ts`

Uma função por método dos repositórios Java usados no cálculo, com o mesmo SQL. O
comentário de cada função diz o método de origem, por exemplo
`ClassificacaoTributariaRepository.buscarClassificacaoTributaria`.

| Grupo | Funções |
|---|---|
| UF e município | `existeUf`, `consultarUfPorSigla`, `buscarSiglaUfDoMunicipio`, `validarMunicipio` |
| Tipo de documento | `buscarTipoDfePorTipo`, `buscarTiposDfeDaClassificacao` |
| CST e cClassTrib | `existeCst`, `consultarSituacaoTributariaPorCodigo`, `buscarClassificacaoTributaria`, `buscarClassificacaoTributariaCalculo` |
| Tratamento | `buscarTratamentoClassificacao`, `buscarTratamentoTributario`, `buscarFundamentacaoClassificacao` |
| Alíquotas | `buscarPercentualReducao`, `buscarAliquotaReferencia`, `buscarAliquotaPadrao`, `buscarAliquotaAdValoremServico`, `buscarAliquotaAdValoremPorClassificacao`, `buscarAliquotaAdValoremProduto`, `buscarAliquotaAdRemProduto`, `existeNcmAdValorem`, `existeNbsAdValorem` |
| Compras governamentais | `buscarValorRedutorCompraGov`, `buscarPercentualTransferenciaCbs` |
| NCM e NBS | `existeNcm`, `existeNbs`, `temAplicavel`, `temCodigoAplicavel`, `temExcecaoAplicavel`, `temAplicavelSemExcecao` |
| Versão | `buscarUltimaVersaoBaseDados` |

Quando não há registro válido na data, a função devolve `null` (ou `false`): é a
resposta explícita de "não encontrado". Valores decimais voltam como `BigDecimal`
(bigdecimal.js), nunca como `number`.

Erro: `ResultadoNaoUnicoError` quando uma consulta que a API oficial lê como resultado
único devolve mais de uma linha. A mensagem é a mesma do Hibernate.

Os testes conferem as consultas com as respostas dos dados abertos da API oficial em
quatro datas: classificações válidas, reduções, tipos de documento, UFs, alíquotas de
referência, NCM e NBS.

### `carregarDados(fontes, ambiente?)` — `src/data/loader.ts`

Baixa o banco e o runtime do SQLite (`sql-wasm.wasm`) de uma versão dos dados e guarda
os dois no Cache Storage do navegador, num cache chamado `calculanf-dados-<versao>`.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `fontes.versao` | `string` | Versão dos dados (dá nome ao cache) |
| `fontes.urlBanco` | `string` | URL do `calculadora.db` |
| `fontes.urlRuntime` | `string` | URL do `sql-wasm.wasm` |
| `ambiente` | `{ fetch, caches? }` | Opcional; os testes passam versões falsas |

Retorna `{ versao, banco, runtime, doCache }`. `doCache` é `true` quando nada foi
baixado.

Comportamento:

- **Visita repetida:** com a mesma versão, lê do cache e não faz nenhuma requisição.
- **Versão nova:** baixa os arquivos e apaga os caches das versões anteriores.
- **Sem Cache Storage** (modo privado, cota cheia, bloqueio): baixa sempre e segue funcionando.
- **Falha no download:** lança `FalhaDownloadDadosError`, com uma mensagem pronta para
  o visitante, `podeTentarNovamente: true` e a `url` que falhou. Para tentar de novo,
  basta chamar `carregarDados` outra vez. Nada incompleto fica no cache.

## Motor (`src/engine/`)

### `createEngine(opcoes)` — `src/engine/index.ts`

| Opção | Tipo | Descrição |
|---|---|---|
| `sqlJs` | `SqlJsStatic` | Módulo sql.js já iniciado |
| `database` | `Uint8Array` | Bytes do `calculadora.db` |
| `versao` | `{ upstreamCommit?, buildDate? }` | Opcional: conteúdo do `version.json` da release de dados |
| `agora` | `() => Date` | Opcional: relógio do `timestamp` dos erros |
| `versaoAplicacao` | `string` | Opcional: valor de `x-calc-app-version` (padrão `1.7.3`, a versão oficial reproduzida) |

Retorna `Engine`:

| Membro | Descrição |
|---|---|
| `calcularRegimeGeral(entrada)` | Calcula CBS, IBS (UF e município) e Imposto Seletivo; aceita texto JSON ou objeto |
| `versaoDados` | Versão das tabelas oficiais, por exemplo `V0074` |
| `fechar()` | Libera o banco |

### Resultado: `RespostaCalculo`

| Campo | Descrição |
|---|---|
| `status` | Status HTTP que a API oficial daria: 200, 400, 404, 422 ou 500 |
| `body` | Em caso de sucesso, o ROC (`objetos`, `total` e, em compras governamentais, `oper`). Em caso de erro, o corpo de problema |
| `headers` | `x-calc-app-version`, `x-calc-db-version` e, quando se aplica, `x-warning-dados-simulados` (1 a 6, mesmo significado da API oficial). Vazio em erros |
| `dataVersion` | `{ upstreamCommit, versaoBaseDado, buildDate }`: de onde vieram os dados. Não faz parte da resposta oficial e não altera o `body` |

`calcularRegimeGeral` nunca lança exceção: entrada malformada, vazia ou falhas
inesperadas voltam como corpo de erro.

### Corpos de erro

Mesmo formato do Spring `ProblemDetail` da API oficial, com as chaves em ordem
alfabética e `timestamp` no fim:

```json
{
  "detail": "Classificação tributária não encontrada para código 999999 e data 2026-01-01 (CBS e IBS)",
  "instance": "/api/calculadora/regime-geral",
  "status": 404,
  "title": "Classificação tributária não encontrada",
  "type": "http://localhost/errors/classificacao-tributaria-nao-encontrada",
  "timestamp": "2026-12-18T12:00:00Z"
}
```

| Situação | Status | Exemplo de `detail` |
|---|---|---|
| JSON inválido ou tipo errado | 400 | `JSON parse error: Cannot deserialize value of type ...` |
| Campo obrigatório ou fora do limite | 400 | `Um ou mais campos são inválidos - [itens[0].cst: Informar somente dígitos] ` |
| Campo inválido para a operação | 400 | `Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)` |
| Cadastro não encontrado | 404 | `Município de código 1 não encontrado` |
| Regra de negócio | 422 | `A base de cálculo declarada (800.00) diverge da base calculada a partir dos componentes informados (837.00)` |
| Falha interna | 500 | mensagem da exceção |

As mensagens de validação de campo ficam em inglês, como na API oficial (Bean
Validation). As demais estão em português.

## Garantias

- **Sem ponto flutuante:** valores monetários e alíquotas usam bigdecimal.js, com
  arredondamento HALF_EVEN como na API oficial. Um teste falha se o motor usar
  `number` para valores.
- **Fórmulas sem execução de código:** as expressões guardadas no banco passam por um
  avaliador próprio que só aceita números, variáveis, `+ - * /` e parênteses.
- **Determinismo:** a API oficial processa itens e tributos em paralelo. Quando uma
  entrada tem vários erros, ela pode apontar qualquer um. O motor sempre segue a ordem
  dos itens e calcula CBS, IBS UF e IBS município nessa ordem.
- **Paridade:** a suíte `tests/parity` roda o motor em todas as respostas de
  referência da API oficial e exige igualdade campo a campo (veja
  [dados-oficiais.md](dados-oficiais.md)).
