# Próximos passos

Estado em 21/12/2026. Atualize este arquivo ao fim de cada sessão de trabalho.

## Onde está o trabalho

| Item | Estado |
| --- | --- |
| Change em andamento | `add-brand-identity` (design e tasks escritos) |
| Branch | `main` |
| Paridade | 553/553 respostas iguais às da API oficial |
| Testes | 807 testes; 96,8% stmts / 91,5% branches |
| Upstream fixado | `0d4b073da96d` (app 1.7.3, banco V0074), em `data-source.json` |
| Release | `data-0d4b073da96db8d015e50736d1552bbc7623224e` criada com sucesso |

O CI tem três jobs, que rodam em todo PR e push na `main`:

- `check`: tipos, lint e build;
- `references`: chama `references.yml`, que sobe a API oficial e gera as respostas;
- `parity`: roda `npm run test:coverage` sobre o banco e as respostas do job `references`.

## Change concluída: `add-rtc-tax-engine` (80/80 tarefas)

O motor de cálculo, o pipeline de dados, o workflow de refresh e a notificação por issue estão todos implementados e mergeados na `main`.

**7 tarefas marcadas como UNWORKABLE** porque dependem de commits novos no repositório da Receita Federal (`ReceitaFederal/calculadora-rtc-regime-regular`), um repo do governo ao qual não temos acesso: 9.4, 9.5, 9.7, 9.8, 9.9, 9.10. A task 9.3 foi verificada por dispatch manual. O script de notificação (9.6) e a documentação (9.11) estão completos.

## Change em andamento: `add-brand-identity`

| Tarefa | O que fazer |
| --- | --- |
| **1.1–1.5** | SVG do logo (símbolo + wordmark), versões clara/escura, ícone simplificado, documentação de uso |
| **2.1–2.3** | Favicon, app icons, `manifest.json` |
| **3.1–3.2** | Imagem Open Graph (1200×630) e meta tags |
| **4.1–4.5** | Tokens de design em CSS custom properties (cores, tipografia, cortes, espaçamento) |
| **5.1–5.5** | Baixar e servir fontes self-hosted (Newsreader, Public Sans, IBM Plex Mono) em WOFF2 |
| **6.1–6.4** | Fundo parallax (CSS + JS determinístico, respeita `prefers-reduced-motion`) |
| **7.1–7.7** | Quality gates (build, lint, typecheck, coverage, verificação visual) |

## Depois desta change

Siga a ordem do [`roadmap.md`](roadmap.md):

- `add-site-shell`: site publicado com o domínio, páginas estáticas, layout responsivo, tema claro/escuro, navegação, compartilhamento, páginas institucionais.
- `add-security-hardening`: Cloudflare (HTTPS, DDoS, firewall, Turnstile).
- `add-usage-analytics`: medição anônima.
- E as demais na ordem do roadmap.
