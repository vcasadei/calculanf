# Dados legais do simulador PME: histórico de versões

Cada mudança em `diretos.json` ou `pessoa.json` exige uma versão nova em `versao.json`, com o hash
SHA-256 novo, e uma linha aqui. O teste `dados.test.ts` falha quando o hash não confere.

| Versão | Data | O que mudou | Aprovação |
| --- | --- | --- | --- |
| pme-2026.12.1 | 22/12/2026 | Primeira versão, a partir do levantamento em `docs/dados-pme.md` | Dono, no PR #65 |
