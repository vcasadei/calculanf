---
title: 'Médicos e profissionais de saúde: o que muda?'
description: 'Consultórios e clínicas têm desconto na CBS e no IBS. Veja quanto, como ficam Simples e Lucro Presumido e o papel do fator R.'
grupo: perfil
publicado: '2026-12-26'
revisado: '2026-12-26'
fontes:
  - norma: 'LC 214/2025'
    artigo: 'arts. 127, 130 e 475, § 11; Anexos III, XX e XXII'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm'
  - norma: 'LC 123/2006'
    artigo: 'art. 18, §§ 5º-B, XVI, XIX, XX e XXI, 5º-J e 5º-M'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm'
  - norma: 'Decreto-Lei 406/1968'
    artigo: 'art. 9º, §§ 1º e 3º: ISS fixo'
    url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del0406.htm'
  - norma: 'Lei 9.249/1995'
    artigo: 'arts. 15 e 20: Lucro Presumido'
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm'
  - norma: 'EC 132/2023'
    artigo: 'ADCT, arts. 126, 128 e 129'
    url: 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm'
simulador:
  pagina: /simulador-pme
  respostas: perfil=saude
rascunho: true
---

# Médicos e profissionais de saúde: o que muda?

Consultórios, clínicas e laboratórios têm um desconto importante na reforma: os serviços de saúde pagam a CBS e o IBS com **redução de {{reducao}}**. Mesmo assim, o resultado muda conforme o regime da empresa, o pró-labore e o ISS que você paga hoje.

## O desconto da saúde

A redução vale para os serviços de saúde humana listados no Anexo III da lei ([LC 214/2025, art. 130][214]). A lista é por código de serviço. Antes de contar com o desconto, confirme com o contador se o código da sua nota está nela.

Veja uma consulta de {{venda}}, fora do Simples:

| Comparação | 2027 | 2033 (referência) |
| --- | --- | --- |
| Alíquota normal | {{soma2027}} | {{soma2033}} |
| Alíquota da saúde | {{aliquota2027}} | {{aliquota2033}} |
| CBS | {{cbsVenda2027}} | {{cbsVenda2033}} |
| IBS | {{ibsVenda2027}} | {{ibsVenda2033}} |
| **Total** | **{{totalVenda2027}}** | **{{totalVenda2033}}** |

A alíquota de 2033 ainda não foi fixada. Usamos a referência de {{soma2033}}, com base no [art. 475, § 11, da LC 214/2025][214].

### Não confunda com o desconto das profissões

Advogados, engenheiros, contadores e outras profissões têm uma redução menor, de {{reducaoProfissoes}} ([LC 214/2025, art. 127][214]). Médicos veterinários estão nessa lista, e não na da saúde humana. Médicos e dentistas usam o desconto da saúde.

## No Simples Nacional

Dentro do DAS, o desconto **não aparece**: a guia segue a tabela do Simples, com a CBS e o IBS já embutidos a partir de 2027. O que pesa é a tabela em que você está:

- **Anexo III**, mais barato, quando a folha com o pró-labore chega a {{limiar}} do faturamento;
- **Anexo V**, mais caro, abaixo disso.

Isso vale para medicina, enfermagem, odontologia, psicologia, fisioterapia, fonoaudiologia, nutrição e outras áreas ([LC 123/2006, art. 18, §§ 5º-B e 5º-M][123]). A conta está no guia sobre o [fator R](/guia/fator-r).

## Um exemplo: {{receita}} por mês

Profissional sem empregados, em São Paulo, que atende pessoas físicas e fatura {{receita}} por mês. O total soma os impostos da empresa e os da pessoa, em 2027, com o melhor pró-labore de cada opção:

| Opção | Pró-labore | Total por mês |
| --- | --- | --- |
| Simples, tudo dentro do DAS | {{prolaboreDentro}} | {{totalDentro}} |
| Lucro Presumido | {{prolaborePresumido}} | {{totalPresumido}} |
| Simples, CBS e IBS por fora | {{prolaboreFora}} | {{totalFora}} |

As opções ficam perto umas das outras. Uma mudança no faturamento, um empregado a mais ou um ISS diferente pode inverter a ordem. A conta usa ISS de {{iss}} no Lucro Presumido. Não inclui os gastos do consultório.

## O ISS fixo vai acabar

Muitas sociedades de médicos, dentistas e psicólogos pagam um ISS fixo por profissional, em vez de uma porcentagem da nota ([Decreto-Lei 406/1968, art. 9º, §§ 1º e 3º][406]). O valor depende da lei de cada cidade.

O ISS deixa de existir em 2033 ([EC 132/2023, ADCT, art. 129][ec]). Quem hoje paga pouco com o ISS fixo sente mais a mudança, porque o IBS é cobrado sobre o valor do serviço. Entre 2029 e 2032, o IBS sobe um pouco a cada ano.

Se este é o seu caso, marque a opção do ISS fixo no simulador e informe o valor por profissional.

## As compras passam a ajudar

Fora do Simples, ou no Simples com CBS e IBS por fora, a empresa desconta o imposto pago nas compras do negócio, como materiais, equipamentos, aluguel de empresa e software ([LC 214/2025, art. 47][214]). Salários e pró-labore não dão desconto.

Uma clínica com muitos equipamentos e materiais ganha mais com isso do que um consultório em que quase todo o gasto é com pessoas.

## Quem paga: paciente ou plano?

- **Paciente pessoa física** não usa crédito. Para ele, importa o preço final.
- **Convênios, hospitais e empresas** têm regras próprias e podem perguntar quanto de CBS e IBS vem na sua nota. Peça a eles, por escrito, como pretendem tratar a mudança.

## O que fazer

1. Confirme o código de serviço da sua nota.
2. Calcule o fator R dos últimos 12 meses.
3. Veja se você paga ISS fixo e quanto.
4. Simule e leve o resultado ao contador antes de mudar de regime.

[ec]: https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm
[214]: https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214compilado.htm
[123]: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm
[406]: https://www.planalto.gov.br/ccivil_03/decreto-lei/del0406.htm
