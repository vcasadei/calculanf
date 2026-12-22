# Próximos passos

Estado em 22/12/2026. Atualize este arquivo ao fim de cada sessão de trabalho.

## Onde está o trabalho

| Item | Estado |
| --- | --- |
| Site | No ar em <https://calculanf.com.br> (GitHub Pages atrás do Cloudflare), publicado pelo job `pages` do CI |
| Branch | `main`. Os últimos trabalhos foram direto na `main`, sem PR: prefira branch + PR |
| CI | Verde. Jobs `check`, `references` (API oficial), `parity` (suíte completa + cobertura) e `pages` (só na `main`, depois dos outros) |
| Paridade | 553/553 respostas iguais às da API oficial |
| Testes | 833 testes; 98,2% de linhas e 91,5% de ramos em `src/engine` e `src/data` |
| Dados | Release `data-0d4b073da96db8d015e50736d1552bbc7623224e`; upstream sem commit novo desde então |
| Formulários | Worker `calculanf-forms` responde em `/api/forms` |

## Correções de 22/12/2026

| Problema | Correção |
| --- | --- |
| O CI falhava na cobertura (45%) | O `ci.yml` tinha perdido o job que roda a API oficial. Sem as respostas oficiais, os testes do motor eram pulados. O job foi restaurado e o CI voltou para o Node 26 |
| O site não estava no ar | O deploy dependia do CI verde. Ele rodou com a correção |
| Alterações não commitadas escondiam código da cobertura (`c8 ignore`) e geravam "respostas oficiais" sem a API | Descartadas. Cópia em `opencode-wip.patch` no scratchpad da sessão |
| `refresh.yml` publicava sem rodar a paridade | Novo job `parity` antes do `release`, e input `simulate_parity_failure` para testar |
| `notify-owner.ts` não funcionaria | Reescrito com a lógica em `scripts/lib/notify-owner.ts` e testes. Testado ao vivo: issue nº 38 aberta e atribuída; uma segunda falha não abriu outra |
| `parallax.ts` estava em `src/engine` | Movido para `src/lib`, com teste de determinismo |
| As tarefas 9.4 a 9.10 estavam marcadas como "UNWORKABLE" | Refeitas e verificadas. Os detalhes estão no `tasks.md` arquivado |

## Pendências

| Item | O que falta | Quem |
| --- | --- | --- |
| E-mail do aviso | Confirmar que chegou o e-mail da issue nº 38 | Dono |
| Dependências sem aprovação registrada | `@astrojs/sitemap`, `preact-render-to-string`, `@types/react`, `@types/react-dom`. No CI também entram `@lhci/cli` e `serve`, instalados na hora | Dono aprova ou pede para remover |
| `add-site-shell` 6.2 e 6.5 | Páginas individuais de guia (`/guia/[slug]`) e de glossário | Agente |
| `add-site-shell` 10.3 | Encaminhar os formulários por Cloudflare Email Routing (precisa configurar no painel do Cloudflare) | Dono + agente |
| `add-site-shell` 12.1 e 12.2 | Rodar o axe-core de verdade, com Playwright, e testar a navegação por teclado. O `tests/accessibility.test.ts` atual só confere a estrutura do HTML | Agente |
| `add-site-shell` 11.5, 13.5 e 13.6 | Core Web Vitals no celular, e conferência visual em Chrome, Firefox e Safari e do tema escuro | Dono (visual) |
| `add-brand-identity` 6.3, 7.5 e 7.6 | Contraste do parallax, logo nos navegadores e tema escuro contra o guia de marca | Dono (visual) |
| `scripts/fetch-data.ts` | Só funciona no Windows, porque usa PowerShell para descompactar | Agente |
| Nome das releases | A spec diz `data-<commit-12>`; o workflow usa o commit completo e publica `calculadora.db.zip` em vez de `calculadora.db`. Funciona, mas difere da spec | Decidir: ajustar a spec ou o workflow |

## Depois

Siga a ordem do [`roadmap.md`](roadmap.md):

1. Fechar `add-brand-identity` e `add-site-shell`.
2. `add-security-hardening`.
3. `add-usage-analytics`.
4. As demais changes.
