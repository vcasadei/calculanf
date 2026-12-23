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

## Estado da operação

A tela guarda a operação como a própria requisição oficial (`OperacaoInput`), em `src/itens/estado.ts`. Os números ficam como foram digitados (sem ponto flutuante), e campos que a tela não mostra, mas vieram de um arquivo importado, são mantidos.

| Ação | Regra |
| --- | --- |
| Nova operação | `id` "calculanf-itens", `versao` "1.0.0" (a API exige os dois), a data do fato gerador e um item com `numero` 1 |
| Adicionar e duplicar | O item novo recebe o maior número + 1; a cópia fica logo depois do original |
| Remover | Os outros itens mantêm seus números |
| Números digitados | Aceita "1.234,56" e "1234.56". O que não for número vai como texto, e o motor responde com o erro oficial do campo |
| Campo apagado | Sai da requisição |

## Erros

A mensagem é sempre a oficial, sem mudança; `src/itens/erros.ts` só decide onde ela aparece.

| Erro | Onde aparece |
| --- | --- |
| Campo inválido de um item (`[itens[1].cClassTrib: ...]`) | No item 2, junto ao campo |
| Campo inválido da operação (`[uf: ...]`) | No bloco da operação |
| Erro de negócio (422) que cita o código de um único item (cClassTrib, NCM, NBS ou CST) | Naquele item |
| Qualquer outro | Num aviso acima dos itens |

## Memória de cálculo

| Modo | Conteúdo |
| --- | --- |
| Original | O texto `memoriaCalculo` oficial de cada tributo, sem mudança |
| Leitura simples | Base, alíquota, redução (com a alíquota efetiva), diferimento e valor de cada tributo, e para o Imposto Seletivo também a alíquota específica e a quantidade. Os números são os do resultado oficial, só formatados em português; nada é calculado. Outros grupos do resultado (tributação regular, compra governamental etc.) são citados pelo nome, com remissão ao original |

O teste `leitura.test.ts` percorre todas as respostas oficiais gravadas e falha se a leitura mostrar algum número que o resultado oficial não tem.

## Arquivos e link

| Ação | Regra (`src/itens/arquivo.ts`) |
| --- | --- |
| Exportar a requisição | `calculanf-requisicao-AAAA-MM-DD.json`, no formato da requisição oficial, com os números como foram digitados |
| Exportar a resposta | `calculanf-resposta-AAAA-MM-DD.json`, a resposta do motor sem mudança |
| Importar | O arquivo é lido no navegador (limite de 1 MB) pelo mesmo caminho do motor (`lerJson`, `lerOperacao`, `validarOperacao`). Um arquivo inválido recebe a mesma mensagem que a API daria, com o nome do campo, e a tela continua com o que já estava |
| Link | A requisição comprimida (deflate) em base64url, depois de `#op=`. O que vem depois do `#` não vai para nenhum servidor. Acima de 4.000 caracteres, a tela oferece o arquivo em vez do link |
| Link quebrado | "O link está incompleto ou foi alterado. Peça um link novo a quem enviou." |
