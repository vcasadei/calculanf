# Segurança

Proteções do site e onde fica cada configuração. Decisões completas em `openspec/changes/add-security-hardening/design.md`.

## O que está protegido

| Proteção | O que faz | Onde fica |
| --- | --- | --- |
| Content Security Policy | Só carrega scripts do próprio site (por hash), o Turnstile, a BrasilAPI e a medição | `astro.config.mjs` (`security.csp`) e `scripts/csp-estilos.ts`, que reescreve `style-src` depois do build |
| Cabeçalhos de segurança | HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` (câmera, microfone, localização, pagamento e USB bloqueados) e `frame-ancestors 'none'` | Cloudflare → Rules → Transform Rules → Response Header, regra "Cabeçalhos de segurança" |
| Conferência dos cabeçalhos | Falha se algum cabeçalho sumir ou mudar, na home e no `/simulador-pme` | `scripts/check-headers.ts` (roda de qualquer computador: `node scripts/check-headers.ts`). O workflow `headers.yml` recebe 403 do Bot Fight Mode nos servidores do GitHub; esperando a decisão do dono |
| Limite de envios | 5 envios a cada 10 s por IP em `/api/forms`, bloqueio de 10 s; Bot Fight Mode | Cloudflare → Security → WAF → Rate limiting rules |
| Formulários | Turnstile e limites por hora no Worker | `workers/forms`, publicado pelo job `worker` do CI |
| Banco oficial | O navegador confere o SHA-256 do download; se não bater, apaga o cache e baixa de novo uma vez | `src/data/loader.ts` |
| Branch `main` | Só entra por PR com os checks verdes; push direto e force push recusados, sem exceção | GitHub → Settings → Rules → Rulesets → "main" |
| Dependências | Dependabot semanal (npm e Actions); `npm audit --audit-level=critical --omit=dev` no CI | `.github/dependabot.yml`, job `check` |
| Código | CodeQL em todo PR e semanal; gitleaks em todo o histórico | `codeql.yml`, `gitleaks.yml` |
| Contato para falhas | `security.txt` apontando para a página de contato; teste falha 30 dias antes de vencer | `public/.well-known/security.txt` |

## Checks obrigatórios da `main`

| Check | Workflow |
| --- | --- |
| `check`, `parity`, `e2e`, `worker`, `references / references` | `ci.yml` |
| `scan` | `gitleaks.yml` |
| `analyze` | `codeql.yml` |

## Segredos

| Segredo | Para quê |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Publicar o Worker de formulários (modelo "Edit Cloudflare Workers", limitado à conta e à zona) |

Nenhum segredo fica em arquivo; o gitleaks barra o PR que tentar.
