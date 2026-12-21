# Próximos passos

Estado em 21/12/2026. Atualize este arquivo ao fim de cada sessão de trabalho.

## Onde está o trabalho

| Item | Estado |
| --- | --- |
| Change em andamento | `add-rtc-tax-engine` (73 de 80 tarefas feitas) |
| Branch | `feat/3-rtc-tax-engine`, tudo enviado ao GitHub, nada pendente localmente |
| PR | [#15](https://github.com/vcasadei/calculanf/pull/15) **mergeado na `main`** |
| Paridade | 553/553 respostas iguais às da API oficial |
| Testes | 794 testes; 98,2% de linhas e 91,5% de ramos de cobertura |
| Upstream fixado | `0d4b073da96d` (app 1.7.3, banco V0074), em `data-source.json` |
| Release | `data-0d4b073da96db8d015e50736d1552bbc7623224e` criada com sucesso |

O CI tem três jobs, que rodam em todo PR e push na `main`:

- `check`: tipos, lint e build;
- `references`: chama `references.yml`, que sobe a API oficial e gera as respostas;
- `parity`: roda `npm run test:coverage` sobre o banco e as respostas do job `references`.

## O que falta em `add-rtc-tax-engine`

Os detalhes de cada tarefa estão em
[`tasks.md`](../openspec/changes/add-rtc-tax-engine/tasks.md). As decisões já tomadas estão nas
seções 9, 10 e 11 do [`design.md`](../openspec/changes/add-rtc-tax-engine/design.md).

| Tarefa | O que fazer | Bloqueio |
| --- | --- | --- |
| **9.1** | Criar `.github/workflows/refresh.yml`. Roda por cron diário e também manualmente. Passos: (1) ler o commit mais novo do upstream; (2) parar se a release `data-<commit-12>` já existe; (3) chamar `references.yml` (`workflow_call`, input `commit`) e os testes; (4) só se tudo passar, criar a release com `calculadora.db`, `version.json`, `references.zip` e `licenses.zip` | ✅ Feito |
| 9.2 | `contents: write` só no job da release, `issues: write` só no job de aviso | ✅ Feito |
| 9.3 a 9.5 | Cenários: mesmo commit duas vezes ✅, commit novo que passa ⏭, commit novo que falha na paridade ⏭ | 9.3; 9.4/9.5 precisam de push upstream |
| **9.6** | `scripts/notify-owner.ts` com testes. Monta o texto da issue: o que houve, commit, o que foi ou não publicado, fixtures e campos que falharam, e arquivos Java portados que mudaram (cruzando com `scripts/ported-files.json`). Abre a issue com o label `atualizacao-receita`, atribuída ao dono, só se não houver issue aberta para o mesmo commit. Numa publicação bem-sucedida, comenta e fecha as issues abertas com esse label | ✅ Feito |
| 9.7 a 9.10 | Cenários do aviso: falha, código portado alterado, falha repetida sem nova issue, problema resolvido | 9.6; precisa de push upstream |
| 9.11 | Documentar a atualização e os avisos em `docs/dados-oficiais.md`, incluindo a configuração de e-mail do GitHub que o dono deve manter ligada | Conferir que uma issue de teste chega ao e-mail |
| **8.3** | Criar `scripts/fetch-data.ts`. O script `data:fetch` já está no `package.json`, mas o arquivo **não existe**. Ele baixa a última release `data-*` com o token do `gh` e extrai o conteúdo para `data/` | ✅ Feito |
| 3.8 | Cenário "API oficial não sobe": rodar `references.yml` manualmente com `fail_api_start: true`; o job deve falhar sem enviar nada | Precisa de push upstream |
| 11.1 a 11.4 | Verificações finais. Todas passaram: ✅ build, ✅ lint, ✅ typecheck, ✅ 807 testes com 96.8% stmts / 91.5% branches | — |
| 11.5 | O refresh rodou verde na `main` e a release existe (`gh release list --limit 1`) | ✅ Feito |

### Ordem sugerida

1. ~~Fazer 9.6 (script e testes) e 9.1/9.2 (workflow) no mesmo PR #15.~~ Feito.
2. ~~**Decisão do dono:** aprovar e fazer o merge do PR #15 na `main`.~~ Feito.
3. ~~Na `main`, disparar o refresh manualmente e conferir que a release foi criada (9.1, 11.5).~~ Feito.
4. Rodar os cenários que dependem da `main` (3.8, 9.3 a 9.5, 9.7 a 9.10) e criar o
   `fetch-data.ts` (8.3).
5. Arquivar a change: `openspec archive add-rtc-tax-engine`.

## Depois desta change

Siga a ordem do [`roadmap.md`](roadmap.md):

- `add-brand-identity`: a direção v2 já foi aprovada e o guia de marca está em revisão.
- `add-site-shell`.

As outras changes têm só proposal e specs. Falta escrever design e tasks, e o dono revisa cada
um antes da implementação.
