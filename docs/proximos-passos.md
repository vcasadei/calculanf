# Próximos passos

Estado em 21/12/2026. Atualize este arquivo ao fim de cada sessão de trabalho.

## Onde está o trabalho

| Item | Estado |
| --- | --- |
| Change em andamento | `add-brand-identity` (quase concluída) |
| Branch | `main` |
| Paridade | 553/553 respostas iguais às da API oficial |
| Testes | 807 testes; 94,5% stmts / 91,1% branches |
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

### Concluído

| Grupo | O que foi feito |
| --- | --- |
| **1. SVG Logo** | `logo.svg` (símbolo), `logo-wordmark.svg` (claro), `logo-wordmark-dark.svg` (escuro), `logo-symbol.svg` (simplificado), documentação em `guia.md` |
| **2. Favicon/Icons** | `favicon.svg`, PNG favicons, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `manifest.json` |
| **3. OG Image** | `og-image.png` (placeholder), `og-template.html` (template com logo e texto) |
| **4. Design Tokens** | `src/styles/tokens.css` — cores, tipografia, cortes, espaçamento |
| **5. Fontes** | 9 WOFF2 files (Newsreader, Public Sans, IBM Plex Mono), `fonts.css`, `LICENSE` |
| **6. Parallax** | `src/engine/parallax.ts` (gerador determinístico), `src/styles/parallax.css` (3 camadas, prefers-reduced-motion, print) |
| **7. Quality Gates** | Build, lint, typecheck, coverage — todos passando |

### Pendente (para a change 3: site shell)

| Tarefa | O que falta |
| --- | --- |
| **3.2** | Adicionar meta tags `og:image` e `twitter:image` ao HTML head (requer o shell) |
| **6.3** | Inserir container parallax no layout do shell (requer o shell) |
| **7.5** | Verificação visual manual do logo SVG nos browsers |
| **7.6** | Verificação visual manual do tema escuro |

## Depois desta change

Siga a ordem do [`roadmap.md`](roadmap.md):

- `add-site-shell`: site publicado com o domínio, páginas estáticas, layout responsivo, tema claro/escuro, navegação, compartilhamento, páginas institucionais.
- `add-security-hardening`: Cloudflare (HTTPS, DDoS, firewall, Turnstile).
- `add-usage-analytics`: medição anônima.
- E as demais na ordem do roadmap.
