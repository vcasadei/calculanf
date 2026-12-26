---
title: 'O que é o fator R?'
description: 'O fator R decide se o seu serviço paga menos no Simples Nacional. Veja como calcular, com um exemplo, e os cuidados com o pró-labore.'
grupo: pergunta
publicado: '2026-12-26'
revisado: '2026-12-26'
fontes:
  - norma: 'LC 123/2006'
    artigo: 'art. 18, §§ 5º-B, 5º-D, 5º-I, 5º-J, 5º-K, 5º-M e 24; Anexos III e V'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm'
  - norma: 'LC 214/2025'
    artigo: 'art. 517 (meses usados na conta a partir de 2027) e Anexos XX e XXII'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm'
  - norma: 'Lei 8.212/1991'
    artigo: 'art. 21: INSS do sócio'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm'
  - norma: 'Lei 9.250/1995'
    artigo: 'art. 3º-A: redução do imposto de renda mensal'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l9250.htm'
simulador:
  pagina: /simulador-pme
  respostas: perfil=tech
rascunho: true
---

# O que é o fator R?

O fator R é uma conta simples que decide em qual tabela do Simples Nacional o seu serviço entra. Para muita gente, ele é a diferença entre a tabela mais cara e uma bem mais barata.

A pergunta que ele responde é: **quanto do seu faturamento vai para salários e pró-labore?**

## A conta

> Fator R = folha dos últimos 12 meses ÷ faturamento dos últimos 12 meses

- Se der **{{limiar}} ou mais**, o serviço paga pelo **Anexo III**.
- Se der **menos de {{limiar}}**, paga pelo **Anexo V**, que começa bem mais alto.

A regra está na [LC 123/2006, art. 18, §§ 5º-J e 5º-M][123]. A reforma tributária manteve o fator R. O que muda em 2027 são os 12 meses usados: a janela recua um mês ([LC 214/2025, art. 517][214]).

## O que entra na folha

Conta o que foi pago nos 12 meses a pessoas pelo trabalho ([LC 123/2006, art. 18, § 24][123]):

- salários dos empregados;
- pró-labore dos sócios;
- INSS pago pela empresa e FGTS.

**Não entra** a distribuição de lucros. Também não entra o que você paga a outra empresa, como um prestador que emite nota.

## Para quem vale

Só para algumas atividades de serviço. As mais comuns são:

- programação, licenciamento de software e criação de sites;
- medicina, odontologia, psicologia, fisioterapia e outras áreas da saúde;
- engenharia, arquitetura, design e consultoria;
- publicidade, jornalismo e representação comercial.

A lista completa está nos §§ 5º-B, 5º-D e 5º-I do [art. 18 da LC 123/2006][123]. Comércio não usa fator R. Advocacia também não: ela fica no Anexo IV. E a contabilidade fica no Anexo III direto.

## Um exemplo com números

Imagine uma pessoa que trabalha sozinha, sem empregados, e fatura {{receita}} por mês, ou {{receitaAno}} por ano. Veja 2027 em dois cenários:

| Comparação | Pró-labore de {{minimo}} | Pró-labore de {{alvo}} |
| --- | --- | --- |
| Fator R | {{fatorMinimo}} | {{limiar}} |
| Tabela do Simples | Anexo V | Anexo III |
| Alíquota | {{aliquotaV}} | {{aliquotaIII}} |
| Guia do Simples (DAS) | {{dasV}} | {{dasIII}} |
| INSS do sócio | {{inssV}} | {{inssIII}} |
| Imposto de renda | {{irV}} | {{irIII}} |
| **Total por mês** | **{{totalV}}** | **{{totalIII}}** |

O INSS subiu, mas a guia caiu muito mais. No fim, sobram {{economia}} por mês, ou {{economiaAno}} por ano, só por mudar a divisão entre pró-labore e lucro.

## Quando não compensa

Aumentar o pró-labore também aumenta o INSS do sócio e, dependendo do valor, o imposto de renda. Por isso, a conta certa soma os impostos da empresa **e** os seus. Quanto maior o faturamento, maior o pró-labore necessário, e o imposto de renda começa a pesar.

Há ainda um lado que não é imposto: o INSS maior conta para a sua aposentadoria e para benefícios como o auxílio-doença.

## Três cuidados

1. **O efeito demora.** A conta olha 12 meses. Subir o pró-labore hoje não muda a tabela no mês que vem. O fator sobe aos poucos.
2. **Deixe uma folga.** Se você fica exatamente em {{limiar}} e fatura mais em um mês, pode cair no Anexo V sem perceber. Um pouco acima do mínimo é mais seguro.
3. **O pró-labore precisa ser de verdade.** Ele tem de ser pago e declarado, com o INSS recolhido. Não basta anotar na planilha.

## Como descobrir o seu

1. Some o faturamento dos últimos 12 meses.
2. Some salários, pró-labore, INSS da empresa e FGTS do mesmo período.
3. Divida o segundo pelo primeiro.

Se deu perto de {{limiar}}, vale simular. O nosso Simulador PME testa vários valores de pró-labore e mostra o que deixa mais dinheiro com você.

[214]: https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm
[123]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm
