# Simulador PME: como o cálculo funciona

O código está em `src/pme/`, e a tela em `src/components/pme/`. Os dados legais ficam em `src/pme/dados/`. O levantamento com as fontes e as decisões do dono (D1 a D10, P1 a P3) está em [`dados-pme.md`](dados-pme.md).

Página [`/simulador-pme`](https://calculanf.com.br/simulador-pme/). Compara o MEI, o Simples Nacional (com a CBS e o IBS dentro ou fora do DAS) e o Lucro Presumido, somando os impostos da empresa e os do sócio, e indica o pró-labore que deixa mais dinheiro com a pessoa.

| Computador, tema claro | Celular, tema escuro |
| --- | --- |
| ![Pró-labore ideal e opção mais barata](imagens/simulador-pme.jpg) | <img src="imagens/celular-pme-escuro.jpg" alt="O mesmo resultado no celular" width="300"> |

## Peças

| Arquivo | O que faz |
| --- | --- |
| `dados.ts` e `dados/` | Tipos, validação e valores: IRPJ, CSLL, INSS, tabela do IRPF e dividendos, com vigência e fonte |
| `diretos.ts` | IRPJ e CSLL do Lucro Presumido, INSS patronal e INSS do sócio |
| `pessoa.ts` | IRPF sobre o pró-labore (com a redução da Lei 15.270/2025), o lucro isento e a retenção de 10% |
| `opcoes.ts` | Avalia uma opção num ano com um pró-labore: MEI, Simples dentro, Simples por fora, Lucro Presumido |
| `divisao.ts` | Procura a divisão mais barata entre pró-labore e lucro |
| `simular.ts` | Exclusões, ranking, recomendação e visão ano a ano de 2026 a 2033 |
| `perfis.ts` e `perguntas.ts` | Perfis, perguntas, suposições do "Não sei" e conversão das respostas |
| `cnpj.ts` | Dígitos do CNPJ (numérico e alfanumérico), consulta opcional à BrasilAPI e leitura só dos dados da empresa |
| `texto.ts` | Avisos, exclusões, explicação da divisão e resumo para compartilhar |

## Onde ficam as respostas

| Situação | O que acontece (`src/lib/endereco.ts`) |
| --- | --- |
| Enquanto a pessoa preenche | As respostas ficam no histórico da aba (`history.state`), nunca no endereço |
| Recarregar ou voltar | As respostas continuam; somem ao fechar a aba |
| Compartilhar | Só pelo botão "Copiar link", que põe as respostas depois do `#` |
| Abrir um link com respostas | A página preenche o formulário e limpa o endereço |

## Fórmulas

| Parte | Cálculo |
| --- | --- |
| Total de uma opção | Impostos da empresa + INSS do sócio + IR sobre o pró-labore + IR retido sobre o lucro |
| Lucro distribuído | Receita − impostos da empresa − pró-labore − folha − outros custos |
| O que fica com você | Pró-labore − INSS − IR + lucro − IR retido |
| Mesmo preço | Em todas as opções, o cliente paga o mesmo; a CBS e o IBS por fora saem desse preço |
| Divisões testadas | Um salário mínimo, o pró-labore que leva o fator R a 28%, 29% (folga), o pró-labore atual e o teto do INSS (só referência) |
| Empate | Diferença menor que 1% do total da mais barata |
| Ano principal | 2027 (P1); a tabela ano a ano vai de 2026 a 2033 |

## Pró-labore ideal

O resultado abre com um destaque: o pró-labore que deixa mais dinheiro com o sócio na opção mais barata, quanto ele fica por mês e por ano, e quanto perde com o pró-labore atual.

| Pergunta | Resposta |
| --- | --- |
| Por que "mais dinheiro" é o mesmo que "menos imposto"? | O que fica = receita − folha − custos − total de impostos. Receita, folha e custos são iguais em todas as divisões |
| E se o melhor estiver entre duas divisões testadas? | Não está, dentro das regras do simulador: o INSS e o IR crescem com o pró-labore, então o ótimo é o mínimo permitido (salário mínimo) ou o ponto em que o fator R chega a 28% e o Simples passa do Anexo V para o III |

## Exemplo resolvido (2027)

PJ de tecnologia em São Paulo, R$ 20.000,00 por mês, sem empregados, R$ 2.000,00 de custos, ISS 2%, clientes empresa.

| Passo | Valor |
| --- | --- |
| Pró-labore para o fator R chegar a 28% | R$ 5.600,00 (28% de R$ 20.000,00) |
| Anexo III, faixa 2 (12 meses: R$ 240 mil): (240.000 × 11,2% − 9.360) ÷ 240.000 | 7,3% → DAS de R$ 1.460,00 |
| INSS do sócio: 11% de R$ 5.600,00 | R$ 616,00 |
| IR: (5.600 − 616) × 27,5% − 908,73 = 461,87; redução 978,62 − 0,133145 × 5.600 = 233,01 | R$ 228,86 |
| Total por mês | **R$ 2.304,86** |
| Lucro: 20.000 − 1.460 − 5.600 − 2.000 | R$ 10.940,00 (isento) |
| Fica com você | R$ 15.695,14 |

Nesse caso, o Simples por fora do DAS custa R$ 3.788,14, e o Lucro Presumido R$ 4.072,43. O teste e2e `e2e/simulador-pme.spec.ts` usa estas respostas.

## Consulta de CNPJ

| Regra | Como funciona |
| --- | --- |
| Quando consulta | Só quando o visitante clica em "Consultar". Um link compartilhado nunca consulta |
| O que guarda | Nada: o CNPJ não entra no link nem no armazenamento do navegador |
| O que lê | Simples, MEI, datas, CNAE, natureza jurídica, porte, município e UF. Sócios, razão social, endereço e contatos são descartados |
| O que preenche | Estado, município e opção atual, depois de "Usar estes dados". O anexo vem do perfil |
| Falhas | 8 s de limite; mensagens para CNPJ inválido, não encontrado, limite de consultas, serviço fora e sem internet |
| Contrato | `scripts/check-brasilapi.ts` roda toda segunda (workflow `BrasilAPI contract`). A BrasilAPI recusa o user-agent padrão do Node com 429, então o script se identifica |
