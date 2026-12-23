# Calculadora de itens da nota

Cálculo item a item de CBS, IBS e Imposto Seletivo, com o motor oficial no navegador. Change: `openspec/changes/add-invoice-item-calculator`.

## Listas oficiais de códigos

Cada lista vem do banco oficial, com a mesma consulta SQL do endpoint de dados abertos da API. Só entram códigos válidos na data da operação.

| Lista | Função (`src/data/lookups/codigos.ts`) | Endpoint oficial | Paridade |
| --- | --- | --- | --- |
| NCM (8 dígitos) | `listarNcmsVigentes` | `ncm/vigentes?data=` | `codigos.test.ts`, 4 datas |
| NBS (9 dígitos) | `listarNbs` | `nbs/lista?data=` | idem |
| cClassTrib de CBS e IBS, com tratamento, créditos, reduções e documentos | `listarClassificacoesCbsIbs` | `classificacoes-tributarias/cbs-ibs?data=` | idem |
| CST com suas cClassTrib | `listarCstsCbsIbs` | `situacoes-tributarias/cbs-ibs?data=` | idem |
| Base legal de cada cClassTrib | `listarFundamentacoesLegais` | `fundamentacoes-legais?data=` | idem |
| cClassTrib de uma NBS | `listarClassificacoesDaNbs` | `classificacoes-tributarias/nbs?nbs=&data=` | idem (NBS 115022000) |
| cClassTrib de um NCM | `listarClassificacoesDoNcm` | Não existe na API | Lê `NCM_APLICAVEL` por prefixo, sem as exceções válidas, como o motor faz. Só serve para ordenar a busca |

As respostas oficiais vêm do job `references` do CI (`tests/parity/dados-abertos.json`). Sem os arquivos, os testes de paridade são pulados.

## Busca

| Regra | Como funciona (`src/itens/busca-codigos.ts`) |
| --- | --- |
| Por código | Se a busca só tem dígitos, pontos, traços e espaços, vale o começo do código ("1150.22" acha 115022000) |
| Por descrição | Sem acento e sem maiúsculas; cada palavra digitada precisa começar uma palavra da descrição |
| Ordem | Primeiro as cClassTrib ligadas ao NCM ou à NBS escolhidos; depois a ordem do código |
| Limite | 30 resultados, com aviso quando há mais |
| Nada encontrado | "Nenhum código encontrado para esta data. Tente com menos palavras ou só o começo do código." |
