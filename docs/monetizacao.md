# Estratégia de monetização

Proposta inicial para a change `add-monetization`. Nada aqui está decidido; cada item novo de terceiros precisa de aprovação antes de entrar no projeto.

A receita de anúncio depende de tráfego (`receita ≈ visualizações ÷ 1000 × RPM`), e o RPM no Brasil é menor que em outros mercados. Por isso o plano combina três fontes: anúncios, afiliados com alta intenção de compra e conteúdo que traz tráfego de busca.

## Fontes de receita

| Fonte | Como funciona | Onde aparece | Potencial | Esforço |
|---|---|---|---|---|
| **Anúncios (Google AdSense)** | Pagamento por visualização e clique | Perto do topo e no fim das páginas, calculadoras incluídas, e entre seções dos guias; nunca sobre o conteúdo | Baixo a médio; cresce com tráfego | Baixo |
| **Afiliados de contabilidade online** | Comissão por cliente indicado | No resultado: "Quer ajuda para mudar de regime? Fale com um contador" | **O maior por visitante**: quem simula a melhor opção está prestes a contratar um contador | Médio |
| **Afiliados de ferramentas** | Comissão por assinatura de emissor de nota, ERP, certificado digital, conta PJ | Guias e resultado do cálculo por item | Médio | Médio |
| **Conteúdo para busca (SEO)** | Guias em linguagem simples e páginas por atividade ("imposto da reforma para padaria") geradas a partir do banco oficial | Seção Guias | Multiplica as fontes acima trazendo tráfego | Alto, contínuo |
| **Relatório em PDF** (futuro) | Relatório completo da simulação para levar ao contador, gerado no navegador | Fim da simulação | Baixo a médio | Médio; pagamento por link de pagamento, sem backend |

Os programas de afiliados (contabilidades online, emissores, ERPs, bancos PJ) precisam ser pesquisados um a um: existência do programa, comissão, regras de divulgação.

## Regras para não atrapalhar o usuário

- No máximo dois anúncios por página, e nenhum cobre o conteúdo: sem banner fixo, tela cheia ou janela (dono, 26/12/2026).
- O resultado aparece primeiro; anúncio nunca empurra ou esconde o número.
- Nenhum anúncio dentro do card de resultado nem colado em botões (também é regra do AdSense contra clique acidental).
- No assistente, no máximo um anúncio por tela, fora da área da pergunta.
- Afiliado é identificado como "parceiro" e nunca altera a recomendação: a melhor opção é sempre a do cálculo.
- Espaço do anúncio reservado no layout, para a página não "pular" quando ele carrega.

## Privacidade (LGPD) e aprovação

| Item | Por quê |
|---|---|
| Banner de consentimento antes de qualquer cookie de anúncio ou medição | LGPD; o Google também exige plataforma de consentimento certificada para visitantes da Europa |
| Política de privacidade e termos de uso | Exigidos pelo AdSense e pela LGPD |
| Domínio próprio `.com.br` no GitHub Pages | O AdSense não aprova subdomínio `github.io` |
| Conteúdo original suficiente antes de pedir aprovação | O AdSense recusa site com pouco conteúdo |
| Valores da simulação nunca enviados a anúncio ou medição | Princípio do projeto. Com AdSense nas calculadoras, as respostas saem do endereço da página antes de o anúncio carregar |

## Medição

Para saber o que dá dinheiro é preciso medir visitas, telas usadas e cliques em parceiros. Opções a decidir: Google Analytics 4 (grátis, exige consentimento) ou uma ferramenta sem cookies como Plausible ou GoatCounter (menos dados pessoais, algumas pagas).

## Fases

1. **Lançamento:** site, primeiro simulador, guias iniciais, política de privacidade, consentimento e medição.
2. **Aprovação no AdSense** e primeiros afiliados de contabilidade.
3. **Escala:** páginas por atividade, mais afiliados, relatório PDF.
