# Dados legais do simulador PME: histórico de versões

Cada mudança em `diretos.json` ou `pessoa.json` exige uma versão nova em `versao.json`, com o hash
SHA-256 novo, e uma linha aqui. O teste `dados.test.ts` falha quando o hash não confere.

| Versão | Data | O que mudou | Aprovação |
| --- | --- | --- | --- |
| pme-2026.12.1 | 22/12/2026 | Primeira versão, a partir do levantamento em `docs/dados-pme.md` | Dono, no PR #65 |
| pme-2026.12.2 | 23/12/2026 | Acréscimo de presunção da LC 224/2025 e da LC 239/2026 acima de R$ 5 milhões, limite de R$ 78 milhões do Presumido e trava de 30% na compensação de prejuízos, para o simulador de empresas (`docs/dados-comparativo/pis-cofins-iss.md`, seções 5 e 6; `docs/dados-pme/irpj-inss.md`) | Pendente (PR do simulador de empresas) |
