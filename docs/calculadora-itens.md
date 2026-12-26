# Calculadora de itens da nota

Cálculo item a item de CBS, IBS e Imposto Seletivo, com o motor oficial no navegador. Change: `openspec/changes/add-invoice-item-calculator`.

Página [`/calculadora-itens`](https://calculanf.com.br/calculadora-itens/). A pessoa preenche a operação e os itens (ou importa o JSON da API oficial) e vê os tributos de cada item e a memória de cálculo.

| Formulário | Resultado |
| --- | --- |
| ![Operação e itens](imagens/calculadora-itens-formulario.jpg) | ![Tributos por item e totais](imagens/calculadora-itens-resultado.jpg) |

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
| Endereço da página | Fica sem a operação, que é guardada no histórico da aba (`src/lib/endereco.ts`): recarregar e voltar mantêm; para compartilhar, só o botão "Copiar link" |
| Link quebrado | "O link está incompleto ou foi alterado. Peça um link novo a quem enviou." |

## Tela

| Parte | O que faz | Arquivo |
| --- | --- | --- |
| Worker | Prepara o motor e mantém uma cópia do banco aberta para as listas. Mensagens `calcularItens` (uma chamada ao motor por operação), `buscarCodigos` e `detalhar` | `src/components/itens/motor.worker.ts`, `src/itens/trabalho.ts` |
| Operação | Data do fato gerador, UF, município, `tpDoc`; `gCompraGov` em "Campos avançados da operação" | `CalculadoraItens.tsx` |
| Item | NCM, NBS e cClassTrib com busca, CST, base, quantidade e unidade; os outros grupos da requisição (`impostoSeletivo`, `tributacaoRegular`, `gComponentesBC`, `aliquotasNominais`) em JSON, em "Campos avançados" | `ItemCartao.tsx`, `Campos.tsx` |
| Busca | Por começo do código ou palavras da descrição, só códigos válidos na data. Sem texto digitado, a busca de cClassTrib sugere os códigos ligados ao NCM/NBS do item | `BuscaCodigo.tsx`, `src/itens/consultas.ts` |
| cClassTrib escolhido | Descrição, CST, redução por tributo e base legal, do banco oficial na data. As quebras de linha que o banco grava como `\n` aparecem como " · " | `ItemCartao.tsx` |
| Resultado | Tabela por item (base, CBS, IBS estadual, IBS municipal, IS) e totais, lidos do ROC sem contas; memória de cálculo em leitura simples ou original; aviso de dados simulados quando a API oficial o envia; versões do motor e do banco | `ResultadoItens.tsx`, `src/itens/resultado.ts` |
| Impressão | Esconde botões de arquivo e de ação; a tabela cabe na folha A4 | `CalculadoraItens.css` |

## Aviso de dados simulados

O cabeçalho `x-warning-dados-simulados` traz um número; a tela mostra o nome que a API oficial dá a ele (`TipoWarningDadosSimulados`).

| Valor | Nome na API | Na tela |
| --- | --- | --- |
| 1 | `CASO_GERAL` | caso geral |
| 2 | `CASO_COMPRAS_GOVERNAMENTAIS` | compras governamentais |
| 3 | `CASO_IMPOSTO_SELETIVO` | Imposto Seletivo |
| 4 | `CASO_COMPRAS_GOVERNAMENTAIS_IS` | compras governamentais com Imposto Seletivo |
| 5 | `CASO_ALIQUOTAS_FICTICIAS` | alíquotas fictícias |
| 6 | `CASO_CALCULOS_SIMULADOS` | cálculos simulados |
