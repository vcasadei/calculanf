# Relatório da noite

| Tarefa | Branch | PR | Resultado | Observação |
| --- | --- | --- | --- | --- |
| 1: security.txt | `feat/security-txt` | #90 | Sucesso | Arquivo `security.txt` criado em `/.well-known/`, link adicionado na página de privacidade. typecheck, lint, build, testes e e2e passaram. |
| 2: Dependabot e npm audit | `ci/dependabot-audit` | — | Pulada | `npm audit` falhou: 9 vulnerabilidades (7 moderate, 2 high) em `css-what` / `css-select` / `domutils` (via `@astrojs/preact` → `astro`). Não abre PR até correção das dependências. |
| 3: CodeQL e gitleaks | `ci/codeql-gitleaks` | #91 | Sucesso | Dois workflows criados: `codeql.yml` (análise estática) e `gitleaks.yml` (varredura de segredos). typecheck, lint, build e testes passaram. |
| 4: conferir o checksum do banco oficial | `feat/checksum-banco` | #97 | Sucesso | Verificação de checksum SHA-256 do banco antes de usar. Classes `BancoCorrompidoError` e `sha256Padrao` adicionadas. Workers atualizados. typecheck, lint, build e 1157 testes passaram. |
| 5: busca no glossário | `feat/glossario-busca` | — | Pendente | typecheck, lint, build e testes passaram. |
| 6: scripts/fetch-data.ts fora do Windows | `fix/fetch-data-unzip` | #102 | Sucesso | Função `unzip` atualizada para usar `unzip -q -o` em sistemas não-Windows, mantendo PowerShell/.NET no Windows. typecheck, lint, build e 1149 testes passaram. |
