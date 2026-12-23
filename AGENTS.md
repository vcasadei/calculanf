# CalculaNF: instruções para agentes de código

Leia isto antes de mexer no repositório. O estado atual e o próximo passo estão em
[`docs/proximos-passos.md`](docs/proximos-passos.md).

## Produto

CalculaNF (calculanf.com.br) é uma calculadora da reforma tributária para leigos. É um site
estático, sem backend: o motor roda no navegador (sql.js + bigdecimal.js). A hospedagem é o
GitHub Pages atrás do Cloudflare. Restrições permanentes:

- Só serviços gratuitos.
- Nenhum dado pessoal coletado. Os valores digitados nunca saem do navegador.
- Medição de uso só anônima e agregada.
- Todo resultado mostra a fonte, o cálculo e a base legal, com o aviso "conteúdo
  educativo".

O contexto completo está em [`openspec/config.yaml`](openspec/config.yaml), e o plano em
[`docs/roadmap.md`](docs/roadmap.md).

## Regras do dono (obrigatórias)

1. **Nunca atribua nada a uma IA.** Nada de `Co-Authored-By`, "Generated with...", nem menção
   a assistente em commits, PRs, issues ou arquivos. O autor é sempre só o dono do repositório
   (o git local já está configurado com o e-mail noreply dele).
2. **Método: OpenSpec com o schema `casadei`** (`openspec/schemas/casadei`, CLI `openspec`,
   use `OPENSPEC_TELEMETRY=0`). A ordem é proposal → specs → design → tasks, e o dono revisa
   cada artefato.
   - Specs, design e tasks em **inglês**.
   - `/docs` em **português do Brasil**, com tabelas em vez de prosa longa.
3. **Não invente regra de negócio:** pergunte.
4. **Toda dependência nova precisa de aprovação explícita do dono.** As aprovadas até agora:
   - TypeScript, Vite, Vitest, @vitest/coverage-v8 e ESLint;
   - sql.js e bigdecimal.js;
   - Astro, Preact, @astrojs/sitemap e Wrangler;
   - Playwright, axe-core, @lhci/cli e serve (Lighthouse no CI);
   - fontes self-hosted;
   - pre-commit (instalado com `uv tool install pre-commit`, sem instalar Python à parte) com o hook do gitleaks.
5. **Commits:**
   - Conventional Commits, em inglês.
   - Adicione os arquivos pelo nome (nunca `git add -A`).
   - Testes e documentação vão junto com o código de cada grupo de tarefas.
   - Toda função exportada tem docblock.
6. **Acompanhamento:** cada grupo do `tasks.md` tem uma issue no GitHub e um card no quadro
   <https://github.com/users/vcasadei/projects/1>.
   - Mude o status com `bash scripts/set-issue-status.sh <issue> "Todo|In Progress|Done"`.
   - Ao concluir um grupo, marque os `- [x]` no `tasks.md`, feche a issue com "Grupo concluído
     no PR #N." e comente o progresso no PR.
7. **Qualidade não se contorna:**
   - Nunca use `c8 ignore`, `v8 ignore` ou `exclude` para atingir a cobertura do motor.
   - Nunca gere "respostas oficiais" sem a API da Receita: elas só vêm do job `references`.
   - Nunca remova jobs do CI para ele passar.
   - Uma tarefa só é marcada `[x]` quando foi verificada. Se não dá para verificar, deixe `[ ]` e
     explique o motivo em `docs/proximos-passos.md`.
   - Trabalhe numa branch com PR, e só faça merge com o CI verde.
8. **Visual:** a direção é "Caderneta & Recibo" (`docs/brand/`). Use fonte serifada,
   retângulos com cantos chanfrados, vidro translúcido e blocos estilo Metro. Nada de cards
   arredondados genéricos.

## Ambiente (Windows)

- Node 26 em `C:\Program Files\nodejs`. No Git Bash, rode
  `export PATH="/c/Program Files/nodejs:$PATH"` antes de cada comando.
- O Node 26 roda `.ts` direto (só remove os tipos). Por isso os scripts usam
  `node scripts/x.ts`, sem `tsx`.
- Um script temporário em `.ts` precisa ficar na raiz do repositório para os imports
  resolverem. Apague-o depois.
- Comandos de verificação:
  - `npm run typecheck`, `npm run lint`, `npm run build`;
  - `npm run test:coverage`, com mínimo de 90% de linhas e ramos em `src/engine` e
    `src/data`.

## Dados oficiais (pasta `data/`, fora do git)

Os testes que usam o banco e as respostas oficiais **são pulados** quando os arquivos não
existem. As variáveis `CALCULANF_DB` e `CALCULANF_REFERENCES` mudam os caminhos.

| Arquivo | Como obter |
| --- | --- |
| `data/calculadora.db` + `data/version.json` | `npm run data:build` (clona o upstream no commit de `data-source.json`) |
| `data/references/` | Baixe o artefato `data-<commit>` da última execução verde do CI. Veja abaixo. |

Para baixar as referências (a API oficial em Java não sobe localmente no Windows; ela só
roda no CI):

```bash
ID=$(gh run list --branch <branch> --workflow CI --status success --limit 1 --json databaseId -q '.[0].databaseId')
rm -rf "$TMP/ci" && gh run download "$ID" -D "$TMP/ci"
rm -rf data/references && mkdir -p data/references
(cd data/references && unzip -q "$TMP"/ci/data-*/references.zip)
node scripts/check-parity.ts data/references   # esperado: N/N respostas iguais
```

Novas fixtures em `tests/parity/fixtures/**` só ganham resposta oficial depois de um push,
porque o job `references` do CI as roda na API oficial.

## Armadilhas já descobertas

- O `new SQL.Database(bytes)` do sql.js **altera o array recebido**. Para testes que mudam o
  banco, use `new SQL.Database(Uint8Array.from(original))`.
- As mensagens de erro reproduzem o Jackson 3 / Spring do upstream caractere por caractere.
  Veja `src/engine/entrada.ts` e `src/engine/json.ts` e confira sempre pela paridade.
- O teste que proíbe ponto flutuante barra `Number(`. Use `Number.parseInt(x, 10)` ou
  BigDecimal.
