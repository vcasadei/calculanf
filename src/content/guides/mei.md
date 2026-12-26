---
title: 'MEI: o que muda com a reforma?'
description: 'O MEI continua com valor fixo por mês. Veja o novo limite de faturamento, quanto fica a guia e o que fazer se passar do limite.'
grupo: perfil
publicado: '2026-12-26'
revisado: '2026-12-26'
fontes:
  - norma: 'LC 123/2006'
    artigo: 'arts. 18-A e 18-C'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm'
  - norma: 'LC 238/2026'
    artigo: 'arts. 1º a 3º e 10: novos limites e dois empregados'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm'
  - norma: 'LC 214/2025'
    artigo: 'art. 26, IV (nanoempreendedor) e Anexo XXIII (valores fixos)'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm'
  - norma: 'Lei 8.212/1991'
    artigo: 'art. 21, § 2º, II, "a": INSS do MEI'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm'
  - norma: 'Decreto 12.797/2025'
    artigo: 'salário mínimo de 2026'
    url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm'
simulador:
  pagina: /simulador-pme
  respostas: perfil=mei
rascunho: true
---

# MEI: o que muda com a reforma?

Boa notícia para começar: o MEI continua existindo e continua pagando um valor fixo por mês. A reforma troca alguns centavos dentro da guia. A mudança grande veio de outra lei: o limite de faturamento vai subir.

## O novo limite

| Ano | Pode faturar no ano | Média por mês |
| --- | --- | --- |
| 2026 | {{limite2026}} | {{media2026}} |
| 2027 | {{limite2027}} | {{media2027}} |
| A partir de 2028 | {{limite2028}} | {{media2028}} |

Os valores novos estão na [LC 238/2026, arts. 1º e 2º][238]. A mesma lei condiciona o aumento a uma previsão no orçamento do governo ([art. 3º][238]). Por isso, confirme no Portal do Empreendedor antes de contar com o limite maior.

O que vale é o total do ano. Um mês forte não tira você do MEI, se o ano fechar dentro do limite. Quem abre no meio do ano tem um limite proporcional aos meses que faltam.

## Quanto fica a guia

A guia tem uma parte do INSS, que é {{inssPercentual}} do salário mínimo ([Lei 8.212/1991, art. 21][8212]), e valores fixos bem pequenos dos outros impostos ([LC 214/2025, Anexo XXIII][214]).

| Por mês | 2026 | 2027 | 2029 | 2033 |
| --- | --- | --- | --- | --- |
| INSS | {{inss2026}} | {{inss2027}} | {{inss2029}} | {{inss2033}} |
| ICMS (quem vende produtos) | {{icms2026}} | {{icms2027}} | {{icms2029}} | {{icms2033}} |
| ISS (quem presta serviços) | {{iss2026}} | {{iss2027}} | {{iss2029}} | {{iss2033}} |
| CBS e IBS | {{novos2026}} | {{novos2027}} | {{novos2029}} | {{novos2033}} |
| **Total do comércio** | **{{comercio2026}}** | **{{comercio2027}}** | **{{comercio2029}}** | **{{comercio2033}}** |
| **Total dos serviços** | **{{servicos2026}}** | **{{servicos2027}}** | **{{servicos2029}}** | **{{servicos2033}}** |

Usamos em todos os anos o salário mínimo de 2026, de {{salarioMinimo}} ([Decreto 12.797/2025][sm]). Quando ele subir, a parte do INSS sobe junto. É isso, e não a reforma, que vai mudar a sua guia de um ano para o outro.

## Dois empregados

Hoje o MEI pode ter um empregado. A partir de 2027, pode ter **até dois**, que recebam um salário mínimo ou o piso da categoria ([LC 123/2006, art. 18-C, na redação da LC 238/2026][238]).

## O que continua proibido

O MEI ainda não pode ([LC 123/2006, art. 18-A, §§ 1º e 4º][123]):

- ter sócio;
- ser dono, sócio ou administrador de outra empresa;
- ter mais de um estabelecimento;
- exercer uma atividade fora da lista oficial.

Programação, medicina e advocacia, por exemplo, não entram. A lista das ocupações permitidas está no Portal do Empreendedor.

## E se eu passar do limite?

Depende de quanto você passou ([LC 123/2006, art. 18-A, § 7º, III][123]):

- **Até {{excesso}} acima:** você deixa de ser MEI em janeiro do ano seguinte.
- **Mais de {{excesso}} acima:** a saída vale desde janeiro do **mesmo ano**. Você terá de pagar a diferença de todos os meses.

Nos dois casos, avise a Receita até o fim do mês seguinte àquele em que passou do limite. O caminho mais comum é virar microempresa no Simples Nacional, onde a guia passa a ser uma porcentagem do faturamento.

Se você vê que vai passar muito, não espere dezembro. Fale com um contador no mês em que perceber.

## Vendo para empresas: muda algo?

Pode mudar. Uma empresa fora do Simples vai preferir fornecedores que geram crédito de CBS e IBS. A guia do MEI tem só centavos ou poucos reais desses impostos, então o desconto que o cliente poderia ter é mínimo. Se a maior parte das suas vendas é para empresas grandes, converse com elas sobre preço. Se você vende para pessoas, nada muda, porque elas não usam crédito.

## Quem fatura bem pouco: o nanoempreendedor

A lei criou uma figura nova: a pessoa física que fatura menos da metade do limite do MEI e não aderiu ao MEI. Ela não paga CBS nem IBS ([LC 214/2025, art. 26, IV][214]). Em 2027, a metade do limite dá {{metade2027}} por ano.

Mas cuidado: o nanoempreendedor não tem CNPJ de MEI nem paga o INSS pela guia. Sem contribuir, o tempo não conta para a aposentadoria nem dá direito ao auxílio-doença. Para muita gente, a guia do MEI continua valendo a pena por causa disso.

## O que fazer agora

1. Some quanto você faturou neste ano.
2. Compare com o limite do ano, e não com o do ano que vem.
3. Se está perto do limite, simule como ficaria no Simples Nacional.

[214]: https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm
[238]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm
[123]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm
[8212]: https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm
[sm]: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm
