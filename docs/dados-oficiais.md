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
