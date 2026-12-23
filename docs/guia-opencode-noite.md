# Guia para o agente local (noite de 22 para 23/12/2026)

Você é um agente de código trabalhando sozinho durante a noite. De manhã, outro revisor confere tudo. Faça **as tarefas na ordem**, uma por vez. Cada tarefa diz exatamente quais arquivos mudar, o que escrever e como verificar.

## Antes de tudo

1. Leia `AGENTS.md` inteiro.
2. Em todo comando do Git Bash, rode antes: `export PATH="/c/Program Files/nodejs:$PATH"`.
3. Comece cada tarefa a partir da `main` atualizada:

```bash
git checkout main && git pull
git checkout -b <branch da tarefa>
```

## Regras que não se negociam

| Regra | O que fazer |
| --- | --- |
| Nunca atribua nada a IA | Nada de `Co-Authored-By`, "Generated with", "opencode", "assistant" ou "AI" em commit, PR, issue ou arquivo. O autor é só o dono do repositório |
| Nunca faça merge | Abra o PR e pare. Não rode `gh pr merge`. Não faça push na `main` |
| Nunca mude o que a tarefa não pede | Se achar outro problema, anote no relatório (veja abaixo) e siga em frente |
| Nunca ajuste um teste para passar | Se um teste existente falhar, o erro está no seu código. Desfaça a mudança |
| Nunca use `c8 ignore`, `v8 ignore`, `exclude`, `@ts-ignore`, `eslint-disable` nem `as any` | Nenhuma exceção |
| Nenhuma dependência nova | Não rode `npm install <pacote>`. Só GitHub Actions oficiais, como a tarefa indicar |
| Commits | Em inglês, Conventional Commits, `git add <arquivo>` pelo nome (nunca `git add -A` nem `git add .`) |
| Docblock | Toda função exportada tem um comentário `/** ... */` com `@param` e `@returns` |
| Sem ponto flutuante | Em `src/engine`, `src/comparativo` e `src/pme`, nada de `Number(`, `parseFloat` nem `Math.` |

## Não invente nada

| Situação | O que fazer |
| --- | --- |
| A tarefa não diz algo (um nome, um valor, um texto, onde colocar) | **Não decida.** Pule a tarefa e escreva no relatório: "Faltou: ..." |
| O código real não é como o guia descreve (função com outro nome, arquivo em outro lugar) | Pare a tarefa e escreva no relatório o que encontrou. Não adapte por conta própria |
| Você quer criar um arquivo que a tarefa não lista | Não crie. Só os arquivos listados podem mudar |
| Um comando pede confirmação ou senha | Não responda. Pule a tarefa e anote |
| Um texto em português para o visitante | Copie exatamente do guia. Não reescreva, não traduza, não "melhore" |
| Um valor de lei, alíquota, data ou link | Nenhum. Esta noite não tem tarefa com valores legais; se aparecer, pare |
| Você terminou uma tarefa e "aproveitou" para arrumar outra coisa | Desfaça a outra coisa antes do commit |

Travas ativas nesta noite (não tente contornar):
- O git recusa commit na `main`, commit com menção a IA, mudança em `package.json`, nas configurações e neste guia, e código com `ignore`, `eslint-disable`, `as any`, `.only` ou `.skip`.
- O git recusa push na `main`.
- O opencode recusa `gh pr merge`, `npm install`, `git push --force`, `--no-verify`, `git reset --hard`, `git rebase`, `rm -rf` e `wrangler`.
- Se uma trava bloquear você, a regra está certa: corrija o seu trabalho ou pule a tarefa.

De manhã, `node scripts/conferir-noite.ts` confere cada branch: arquivos fora da lista, padrões proibidos, atribuição, dependências, merge e CI.

## Verificação padrão

Rode ao fim de **toda** tarefa. Todos os comandos precisam passar:

```bash
npm run typecheck
npm run lint
npm run build
npm run test:coverage
```

Se a tarefa mexe em tela, rode também:

```bash
npm run test:e2e
```

## Quando algo der errado

- Se a verificação falhar, tente corrigir **no máximo duas vezes**.
- Se ainda falhar:
  1. Rode `git stash`, para não deixar nada pela metade.
  2. Anote o problema no relatório.
  3. Passe para a próxima tarefa.
- Nunca deixe a `main` mexida.

**Relatório:** ao terminar cada tarefa, com sucesso ou não, acrescente uma linha em `docs/relatorio-noite.md`, numa tabela com as colunas `Tarefa | Branch | PR | Resultado | Observação`. O relatório vai num PR próprio no fim da noite (tarefa 7).

## Ao fim de cada tarefa que deu certo

```bash
git add <cada arquivo pelo nome>
git commit -m "<mensagem da tarefa>"
git push -u origin <branch>
gh pr create --title "<mensagem da tarefa>" --body "<uma frase do que mudou>. Verificado: typecheck, lint, build e testes."
```

Não marque `[x]` em `tasks.md`: o revisor faz isso de manhã, depois de conferir.

---

## Tarefa 1: `security.txt`

- **Branch:** `feat/security-txt`
- **Mensagem:** `feat(security): publish security.txt with a contact and an expiry date`

1. Crie `public/.well-known/security.txt` com exatamente este conteúdo:

```text
Contact: https://calculanf.com.br/contato
Expires: 2027-12-22T00:00:00.000Z
Preferred-Languages: pt, en
Canonical: https://calculanf.com.br/.well-known/security.txt
Policy: https://calculanf.com.br/privacidade
```

2. Crie `tests/security-txt.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const texto = readFileSync('public/.well-known/security.txt', 'utf8');

describe('security.txt (spec supply-chain-security, Vulnerability disclosure)', () => {
  it('has a contact and the canonical address', () => {
    expect(texto).toMatch(/^Contact: https:\/\/calculanf\.com\.br\/contato$/m);
    expect(texto).toMatch(/^Canonical: https:\/\/calculanf\.com\.br\/\.well-known\/security\.txt$/m);
  });

  it('expires more than 30 days from now (renew it before this test fails)', () => {
    const linha = /^Expires: (.+)$/m.exec(texto);
    expect(linha).not.toBeNull();
    const expira = Date.parse(linha?.[1] ?? '');
    expect(expira - Date.now()).toBeGreaterThan(30 * 24 * 60 * 60 * 1000);
  });
});
```

3. Em `src/pages/privacidade.astro`, logo antes da linha `  <h2>5. Contato</h2>`, acrescente:

```html
  <h2>Segurança</h2>
  <p>Se você encontrou uma falha de segurança no site, conte para nós pela página <a href="/contato">Contato</a>, sem publicar os detalhes antes de corrigirmos. O endereço para pesquisadores também está em <a href="/.well-known/security.txt">/.well-known/security.txt</a>.</p>

```

4. Verifique:
   - rode a verificação padrão;
   - depois de `npm run build`, confira que `dist/.well-known/security.txt` existe (`ls dist/.well-known/security.txt`). Se não existir, anote no relatório e não abra o PR.

---

## Tarefa 2: Dependabot e `npm audit`

- **Branch:** `ci/dependabot-audit`
- **Mensagem:** `ci(security): Dependabot updates and a high-severity npm audit gate`

1. Crie `.github/dependabot.yml`:

```yaml
# Weekly update pull requests for npm packages and GitHub Actions (spec supply-chain-security).
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
      day: monday
    open-pull-requests-limit: 5
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
      day: monday
    open-pull-requests-limit: 5
```

2. Em `.github/workflows/ci.yml`, no job `check`, acrescente este passo **logo depois** do passo que roda `npm ci`. Abra o arquivo e procure por `npm ci`. Use a mesma indentação dos outros passos.

```yaml
      - name: Audit runtime dependencies (high and critical)
        run: npm audit --audit-level=high --omit=dev
```

3. Verifique:
   - rode `npm audit --audit-level=high --omit=dev` localmente;
   - se ele falhar, **não** abra o PR: anote no relatório o pacote e o aviso que ele mostrou;
   - rode a verificação padrão.

---

## Tarefa 3: CodeQL e gitleaks

- **Branch:** `ci/codeql-gitleaks`
- **Mensagem:** `ci(security): CodeQL code scanning and gitleaks secret scan`

1. Crie `.github/workflows/codeql.yml`:

```yaml
name: CodeQL

# Static security analysis of the JavaScript/TypeScript code on every pull request,
# on main and weekly (spec supply-chain-security, Code scanning).

on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: '0 8 * * 1'

permissions:
  contents: read
  security-events: write

jobs:
  analyze:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v5
      - uses: github/codeql-action/init@v3
        with:
          languages: javascript-typescript
      - uses: github/codeql-action/analyze@v3
```

2. Crie `.github/workflows/gitleaks.yml`:

```yaml
name: gitleaks

# Scans the whole history for committed secrets on every pull request and on main
# (spec supply-chain-security, Secrets never committed).

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

3. Verifique:
   - rode a verificação padrão;
   - depois do push, rode `gh pr checks <número do PR>` e espere os jobs `CodeQL` e `gitleaks` terminarem;
   - se o gitleaks apontar um segredo, **não tente apagar o histórico**: anote no relatório o arquivo e a linha que ele mostrou e pare esta tarefa.

---

## Tarefa 4: conferir o checksum do banco oficial

- **Branch:** `feat/checksum-banco`
- **Mensagem:** `feat(data): verify the official database checksum before using it`

**Contexto:**
- O `version.json` publicado junto com o banco tem o campo `sha256`, o SHA-256 em hexadecimal do arquivo `calculadora.db`.
- Hoje, `src/data/loader.ts` não confere esse valor.
- A spec pede: se o hash não bater, descartar o arquivo, baixar de novo uma vez e, se ainda não bater, mostrar um erro.

### 4.1 `src/data/loader.ts`

1. Em `FontesDados`, acrescente o campo opcional:

```ts
  /** SHA-256 (hex) of `calculadora.db`, from the published `version.json`; when given, the download is checked. */
  sha256Banco?: string | undefined;
```

2. Em `AmbienteCarregamento`, acrescente:

```ts
  /** SHA-256 in hex of some bytes; defaults to `crypto.subtle`. */
  sha256?: ((bytes: Uint8Array) => Promise<string>) | undefined;
```

3. Logo depois da classe `FalhaDownloadDadosError`, acrescente esta classe nova:

```ts
/** Raised when the official database does not match its published checksum, even after a fresh download. */
export class BancoCorrompidoError extends Error {
  /** True: a later retry may get an intact file. */
  readonly podeTentarNovamente = true;
  constructor() {
    super('Os dados oficiais baixados estão corrompidos. Tente de novo em alguns minutos.');
    this.name = 'BancoCorrompidoError';
  }
}

async function sha256Padrao(bytes: Uint8Array): Promise<string> {
  const resumo = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
```

4. Em `ambientePadrao()`, acrescente `sha256: sha256Padrao` ao objeto devolvido.

5. Na função `baixar`, acrescente um parâmetro `ignorarCache = false`. Quando ele for `true`, não use `cache?.match(url)`: baixe direto. O resto da função fica igual.

6. Em `carregarDados`, troque o download do banco por esta lógica (o runtime continua igual):

```ts
  let banco = await baixar(ambiente, cache, fontes.urlBanco);
  if (fontes.sha256Banco !== undefined) {
    const calcular = ambiente.sha256 ?? sha256Padrao;
    const esperado = fontes.sha256Banco.toLowerCase();
    if ((await calcular(banco.bytes)) !== esperado) {
      // Corrupted copy (cache or network): drop it and download once more, skipping the cache.
      await cache?.delete(fontes.urlBanco);
      banco = await baixar(ambiente, cache, fontes.urlBanco, true);
      if ((await calcular(banco.bytes)) !== esperado) {
        await cache?.delete(fontes.urlBanco);
        throw new BancoCorrompidoError();
      }
    }
  }
```

7. Atualize o docblock de `carregarDados`: acrescente `@throws BancoCorrompidoError when the database does not match sha256Banco after one fresh download`.

### 4.2 `src/components/preparar-motor.ts`

- Hoje o arquivo baixa `atual.info` (o `version.json`) **depois** de `carregarDados`. Mude a ordem: baixe o `version.json` **antes**, leia o campo `sha256` e passe `sha256Banco` para `carregarDados`.
- O tipo de `versao` passa a incluir `sha256?: string`.
- Se o `version.json` não tiver `sha256` (como no teste local), passe `undefined`.
- O `catch` que hoje devolve `{}` continua igual.

### 4.3 Os dois workers

Em `src/components/comparativo/motor.worker.ts` e em `src/components/pme/motor.worker.ts`:

1. Importe `BancoCorrompidoError` de `../../data/loader.ts`.
2. No `catch` de `preparar()`, troque `erro instanceof FalhaDownloadDadosError ? erro.message` por `erro instanceof FalhaDownloadDadosError || erro instanceof BancoCorrompidoError ? erro.message`.

### 4.4 Testes em `src/data/loader.test.ts`

1. O `CachesFalsos` precisa de um `delete(url)` no objeto `cache`: acrescente `delete: (url: string) => Promise.resolve(l.delete(url)),`.
2. Acrescente um `describe('checksum of the database', ...)` com estes casos (use um `sha256` falso injetado no ambiente, por exemplo `(b) => Promise.resolve(String(b.length))`):

| Caso | Resultado esperado |
| --- | --- |
| Hash certo | carrega normalmente |
| Hash errado no cache, certo na rede | devolve os bytes da rede e `doCache: false` |
| Hash errado duas vezes | lança `BancoCorrompidoError`, e o banco não fica no cache |
| Sem `sha256Banco` | não confere (comportamento antigo) |
| Hash esperado em maiúsculas | aceita |

3. Verifique:
   - rode a verificação padrão e `npm run test:e2e`;
   - a cobertura de `src/data` continua acima de 90% de linhas e de ramos.

---

## Tarefa 5: busca no glossário (`add-site-shell` 6.4)

- **Branch:** `feat/glossario-busca`
- **Mensagem:** `feat(glossary): list every entry from the collection with a search box`

1. Reescreva `src/pages/glossario.astro` inteiro:

```astro
---
/**
 * /glossario: every entry of the `glossary` collection, in alphabetical order, with a search box
 * that filters by name and description, accents ignored (add-site-shell task 6.4).
 */
import { getCollection } from 'astro:content';
import BaseLayout from '../layouts/BaseLayout.astro';

const sem = (t: string): string => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const termos = (await getCollection('glossary')).sort((a, b) => a.data.title.localeCompare(b.data.title, 'pt-BR'));
---

<BaseLayout title="Glossário — CalculaNF" description="Glossário de termos da reforma tributária em linguagem acessível.">
  <h1>Glossário</h1>
  <p>Termos da reforma tributária explicados em linguagem acessível.</p>

  <label for="busca-glossario">Buscar no glossário</label>
  <input id="busca-glossario" type="search" autocomplete="off" />
  <p id="busca-resultado" role="status">{termos.length} termos</p>

  <ul class="glossario">
    {termos.map((t) => (
      <li data-busca={sem(`${t.data.title} ${t.data.description}`)}>
        <a href={`/glossario/${t.id}`}>{t.data.title}</a>
        <p>{t.data.description}</p>
      </li>
    ))}
  </ul>
  <p id="busca-vazia" hidden>Nenhum termo encontrado. Tente outra palavra.</p>
</BaseLayout>

<script>
  const campo = document.getElementById('busca-glossario') as HTMLInputElement | null;
  const itens = [...document.querySelectorAll<HTMLLIElement>('.glossario li')];
  const status = document.getElementById('busca-resultado');
  const vazio = document.getElementById('busca-vazia');
  const sem = (t: string): string => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  if (campo !== null) campo.addEventListener('input', () => {
    const q = sem(campo.value.trim());
    let vistos = 0;
    for (const li of itens) {
      const mostra = q === '' || (li.dataset.busca ?? '').includes(q);
      li.hidden = !mostra;
      if (mostra) vistos++;
    }
    if (status) status.textContent = vistos === 1 ? '1 termo' : `${String(vistos)} termos`;
    if (vazio) vazio.hidden = vistos > 0;
  });
</script>
```

2. Crie `e2e/glossario.spec.ts`:

```ts
/** The glossary search (add-site-shell task 6.4). */
import { expect, test } from '@playwright/test';

test.describe('glossário', () => {
  test('lists every entry and filters by name or description, ignoring accents', async ({ page }) => {
    await page.goto('/glossario/');
    const itens = page.locator('.glossario li:visible');
    await expect(itens).toHaveCount(3);
    await page.getByLabel('Buscar no glossário').fill('contribuicao');
    await expect(itens).toHaveCount(1);
    await expect(itens.first()).toContainText('CBS');
    await expect(page.getByRole('status')).toHaveText('1 termo');
    await page.getByLabel('Buscar no glossário').fill('xyzw');
    await expect(itens).toHaveCount(0);
    await expect(page.getByText('Nenhum termo encontrado. Tente outra palavra.')).toBeVisible();
  });
});
```

3. Verifique:
   - rode a verificação padrão e `npm run test:e2e`;
   - se `getByRole('status')` achar mais de um elemento, troque por `page.locator('#busca-resultado')` **só no teste novo**.

---

## Tarefa 6: `scripts/fetch-data.ts` fora do Windows

- **Branch:** `fix/fetch-data-unzip`
- **Mensagem:** `fix(scripts): unzip with the system tool outside Windows`

1. Na função `unzip` de `scripts/fetch-data.ts`, troque só a chamada do PowerShell por:

```ts
  const comando = process.platform === 'win32'
    ? `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zip}', '${dest}')"`
    : `unzip -q -o '${zipPath.replace(/'/g, "'\\''")}' -d '${destDir.replace(/'/g, "'\\''")}'`;
  const result = run(comando);
```

2. Atualize o comentário acima da função para: `/** Extract a ZIP file: .NET ZipFile via PowerShell on Windows, the system unzip elsewhere. */`.
3. Verifique: rode a verificação padrão. Não é preciso rodar o script.

---

## Tarefa 7: relatório da noite

- **Branch:** `docs/relatorio-noite`
- **Mensagem:** `docs: overnight report`

Abra um PR só com `docs/relatorio-noite.md`, com a tabela das tarefas 1 a 6. Depois, pare.

## O que fica para o revisor (não faça)

| Item | Por quê |
| --- | --- |
| Política de conteúdo (CSP) | Pode quebrar o Turnstile, o motor e o CNPJ; precisa de conferência fina |
| Cabeçalhos e limite no Cloudflare, Bot Fight Mode e proteção da `main` | São configurações de conta, não código |
| Worker publicado pelo CI | Depende do `CLOUDFLARE_API_TOKEN` |
| Medição (`add-usage-analytics`) | Depende das contas do Cloudflare Web Analytics e do Umami |
| Marcar `[x]` em `tasks.md` | Só depois da conferência |
