# Guias

Como escrever, revisar e publicar um guia (change `add-monetization`, grupos 5 e 6).

## Passo a passo

| Passo | O que fazer |
| --- | --- |
| 1 | Crie `src/content/guides/<endereco>.md` com `rascunho: true`. O nome do arquivo vira o endereço `/guia/<endereco>` |
| 2 | Preencha todos os campos abaixo. A montagem falha se faltar algum |
| 3 | Escreva o texto. Cada afirmação sobre a lei precisa de fonte |
| 4 | Valores e percentuais: escreva `{{nome}}` e calcule em `src/guias/exemplos.ts`. Um teste barra número digitado. Só os números usados no texto vão para `numeros.json` |
| 5 | Rode `node scripts/numeros-guias.ts --gravar` (precisa de `npm run data:build`) |
| 6 | O dono lê e aprova. Só então saia de `rascunho: true` e acerte as datas |

## Campos

| Campo | O que é |
| --- | --- |
| `title`, `description` | Título e resumo, usados na lista e no Google |
| `grupo` | `pergunta`, `perfil` ou `atividade` |
| `publicado`, `revisado` | `'AAAA-MM-DD'`, entre aspas |
| `fontes` | Lista com `norma`, `artigo` e `url` |
| `simulador` | `pagina` e, se quiser, `respostas` já preenchidas (`perfil=tech`) para o botão "Simular para o meu caso" |
| `atividade` | Só no grupo `atividade`: o nome em `ATIVIDADES_GUIAS` |
| `rascunho` | `true` enquanto o dono não aprovou. Não vai para o site |

## Guias de atividade

A página mostra sozinha a classificação, a redução, a base legal e um exemplo, vindos das tabelas oficiais. Se faltar algum, o guia não é publicado.

## Quando os dados oficiais mudam

| Onde | O que acontece |
| --- | --- |
| PR | O teste `src/guias/guias.test.ts` falha e lista os guias afetados. Rode o passo 5 e revise o texto deles |
| Publicação | Os números são recalculados com o banco publicado; os guias afetados aparecem como aviso no CI |

Texto que cita uma regra alterada precisa de nova revisão e de nova data em `revisado`.

## Conferência das leis (26/12/2026)

O Planalto não respondeu neste dia. Os artigos novos foram lidos nos textos da Câmara dos Deputados.

| Ponto | O que vale | Fonte |
| --- | --- | --- |
| Meses para escolher CBS e IBS fora do DAS | Setembro e **março**. A LC 214 dizia abril, e a LC 227 mudou | LC 123, art. 13, § 10, na redação da LC 227/2026 |
| Prazo para o 1º semestre de 2027 | Terminou em 30/10/2026 | Resolução CGSN nº 194/2026, no site da Receita |
| Restaurantes | Redução de 40%, sem bebida alcoólica nem produto comprado pronto. O cliente não usa crédito | LC 214, arts. 273 a 276 |
| Salão-parceiro | O repasse ao parceiro não é receita do salão | LC 123, art. 13, § 1º-A; Lei 13.352/2016 |
| Limite maior do MEI | Depende de previsão no orçamento | LC 238/2026, art. 3º |
