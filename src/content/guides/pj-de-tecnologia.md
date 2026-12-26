---
title: 'PJ de tecnologia: como fica com a reforma?'
description: 'Para quem programa, faz design ou consultoria de TI como PJ: Simples ou Presumido, fator R, pró-labore e o crédito do cliente.'
grupo: perfil
publicado: '2026-12-26'
revisado: '2026-12-26'
fontes:
  - norma: 'LC 123/2006'
    artigo: 'arts. 3º, II, e 18, §§ 5º-D, 5º-I, 5º-J e 5º-M'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm'
  - norma: 'LC 214/2025'
    artigo: 'arts. 41, 47 e 475, § 11; Anexos XX e XXII'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm'
  - norma: 'LC 227/2026'
    artigo: 'art. 13, §§ 9º e 10, da LC 123/2006 (nova redação)'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm'
  - norma: 'Lei 9.249/1995'
    artigo: 'arts. 3º, 15 e 20: Lucro Presumido'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm'
  - norma: 'Lei 9.250/1995'
    artigo: 'arts. 3º-A, 6º-A e 16-A: imposto de renda do sócio'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l9250.htm'
simulador:
  pagina: /simulador-pme
  respostas: perfil=tech
rascunho: true
---

# PJ de tecnologia: como fica com a reforma?

Se você programa, faz design ou dá consultoria de TI com CNPJ próprio, três coisas decidem o seu imposto: o regime da empresa, o tamanho do pró-labore e quem é o seu cliente. A reforma mexe na primeira e na terceira.

## O resumo

- **No Simples, pouca coisa muda na guia.** Em 2027, a CBS e o IBS entram no lugar do PIS e da Cofins, dentro do DAS.
- **O fator R continua valendo** e ainda é o que mais economiza para quem trabalha sozinho.
- **No Lucro Presumido, o imposto sobre a nota sobe com os anos**, até a referência de {{soma2033}} em 2033.
- **Cliente empresa vai olhar o crédito.** Ele pode pedir que você pague CBS e IBS por fora do Simples.

## Em qual tabela do Simples você está

Programação, licenciamento de software e criação de páginas ficam no Anexo III quando a folha chega a {{limiar}} do faturamento. Abaixo disso, vão para o Anexo V ([LC 123/2006, art. 18, §§ 5º-D e 5º-M][123]). Design e consultoria seguem a mesma lógica ([§§ 5º-I e 5º-J][123]).

Folha, aqui, é salário mais pró-labore. Para quem trabalha sozinho, só o pró-labore conta. Explicamos a conta no guia sobre o [fator R](/guia/fator-r).

## Exemplo: {{receita}} por mês

Uma pessoa, sem empregados, em São Paulo, com {{receita}} por mês em notas. Estes são os números de 2027 no Simples, com tudo dentro do DAS:

| Por mês | Pró-labore de {{minimo}} | Pró-labore de {{alvo}} |
| --- | --- | --- |
| Fator R | {{fatorMinimo}} | {{limiar}} |
| DAS | {{dasV}} | {{dasIII}} |
| INSS do sócio | {{inssV}} | {{inssIII}} |
| Imposto de renda | {{irV}} | {{irIII}} |
| **Total** | **{{totalV}}** | **{{totalIII}}** |

O pró-labore maior custa INSS e imposto de renda, mas a guia cai tanto que sobram {{economia}} por mês.

## Simples ou Lucro Presumido?

Com o mesmo exemplo, cada opção com o seu melhor pró-labore e clientes que são empresas fora do Simples:

| Opção em 2027 | Total de impostos por mês | Crédito para o cliente |
| --- | --- | --- |
| Simples, tudo dentro do DAS | {{totalDentro}} | {{creditoDentro}} |
| Simples, CBS e IBS por fora | {{totalFora}} | {{creditoFora}} |
| Lucro Presumido | {{totalPresumido}} | {{creditoPresumido}} |

O total soma os impostos da empresa e os da pessoa. A conta usa ISS de {{iss}} no Lucro Presumido e não inclui gastos nem compras.

Para esse perfil, o Simples dentro do DAS é o mais barato. Mas repare na última coluna: o cliente recebe muito mais crédito nas outras duas opções. Se ele descontar isso, a nota "mais cara" pode sair mais barata para ele.

## O que o seu cliente pode pedir

A partir de 2027, uma empresa fora do Simples desconta a CBS e o IBS das notas que recebe ([LC 214/2025, art. 47][214]). Se você está dentro do DAS, ela só desconta a pequena parte que você pagou ali ([art. 47, § 9º][214]).

Por isso, pode surgir a conversa: "você consegue pagar por fora?". Antes de dizer sim:

1. Calcule quanto você pagaria a mais.
2. Peça um reajuste que cubra pelo menos essa diferença.
3. Lembre que a escolha vale por semestre e é feita em março ou em setembro ([LC 123/2006, art. 13, § 10, na redação da LC 227/2026][227]).

Se o cliente é do Simples e paga dentro do DAS, ou é pessoa física, ele não usa crédito. Aí não há motivo para mudar.

## E se o cliente é de fora do Brasil?

A venda de serviço para o exterior tem regras próprias, e a nossa calculadora não faz essa conta. Se parte da sua receita vem de fora, separe esse valor e fale com um contador.

## Lucros: atenção aos valores altos

Desde 2026, lucros acima de {{limiteLucro}} por mês, pagos pela mesma empresa à mesma pessoa, têm retenção de imposto de renda ([Lei 9.250/1995, art. 6º-A][9250]). E quem recebe mais de {{limiteAnual}} por ano pode ter de pagar um imposto mínimo ([art. 16-A][9250]). Abaixo disso, a regra não atinge você.

## O que fazer

1. Descubra o seu fator R dos últimos 12 meses.
2. Veja se os seus clientes usam crédito.
3. Simule com o seu faturamento, porque o melhor pró-labore muda conforme o valor.

[214]: https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm
[227]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm
[123]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm
[9250]: https://www.planalto.gov.br/ccivil_03/leis/l9250.htm
