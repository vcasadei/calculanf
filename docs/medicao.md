# Medição de uso

Mudança `add-usage-analytics`. Toda a lista do que pode ser enviado está em `src/lib/medicao.ts`.

| Serviço | Como entra | O que mede | Cota |
| --- | --- | --- | --- |
| Cloudflare Web Analytics | Injetado pelo Cloudflare na borda (ligado no painel) | Visitas por página, origem, país, aparelho | Sem cota de eventos |
| Umami Cloud | `<script>` no `BaseLayout.astro`, com `data-auto-track="false"`, só em calculanf.com.br, respeita Do Not Track | Só os eventos abaixo | 100.000 eventos por mês |

## Eventos

| Evento | Propriedades (valores fixos) | Quando |
| --- | --- | --- |
| `simulacao` | calculadora, perfil, modo, categoria | 3 s depois do último resultado; uma vez por resultado diferente na visita |
| `nao-sei` | calculadora, pergunta (id) | Ao escolher "Continuar sem saber" |
| `cnpj` | usou=sim | Ao usar os dados do CNPJ |
| `compartilhar` | calculadora, acao | Em cada botão de compartilhar |
| `formulario` | tipo | Após o envio com sucesso |
| `continha` | acao (abrir, sugestao, pergunta, relatar, recibo, preencher, nao-entendi), achou (sim, nao) | Ao abrir a Continha, tocar numa sugestão, perguntar, abrir o relato de uma resposta, mostrar o recibo "Entendi", preencher um simulador por ele ou não entender uma frase. Nunca o texto da pergunta, da frase, da resposta ou um valor |
| `itens` | acao (calcular, importar, exportar, buscar), itens (1, 2-5, 6+) | Na calculadora de itens, ao calcular, importar ou exportar um arquivo e ao buscar um código. Nunca o código, o valor, o `id` da operação ou o número exato de itens |

Valores fora da lista são descartados antes do envio (testado em `src/lib/medicao.test.ts`). O e2e `e2e/medicao.spec.ts` confere que não há cookie, armazenamento ou pedido com valores digitados, e que o site funciona com os serviços bloqueados.

## Amostragem

| Item | Valor |
| --- | --- |
| Taxa atual | 100% (`TAXA_AMOSTRAGEM` em `src/lib/medicao.ts`) |
| Quando baixar | Projeção do mês acima de 90.000 eventos |
| Relatórios | Multiplicam os totais por 1 ÷ taxa |

## Pendente

| Item | Situação |
| --- | --- |
| CSP com as origens dos dois serviços | Entra junto com o grupo 1 de `add-security-hardening` (ainda não há CSP no site) |
| `scripts/check-umami.ts` e `scripts/relatorio-mensal.ts` (tarefa 3.1) | Precisam de um token da API do Umami como secret; aguardam o dono |
