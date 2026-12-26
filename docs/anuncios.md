# Anúncios

Como os anúncios funcionam no site (change `add-monetization`). **Hoje estão desligados**: nenhuma página publicada tem espaço ou aviso de anúncio, nem carrega o script.

## Regras

| Regra | Como é garantida |
| --- | --- |
| No máximo 2 por página, nunca sobre o conteúdo | Espaços fixos no meio da página (`posicoesDaPagina`), conferidos em todas as páginas montadas |
| Nada carrega antes da escolha | O script do Google só é criado para quem aceitou |
| Quem recusa não vê anúncio | Inclusive os não personalizados, que também usam cookies |
| Europa (EEE, Reino Unido e Suíça) e país desconhecido sem anúncio | O país vem de `/cdn-cgi/trace`, do Cloudflare, e não é guardado |
| O que a pessoa digita não vai para o Google | As respostas ficam fora do endereço (`src/lib/endereco.ts`) |
| Página aberta por link com respostas fica sem anúncio naquela visita | O Chrome guarda o endereço original em `performance`, mesmo depois de limpo (conferido em 26/12/2026) |
| A Continha não cobre anúncio | O botão some enquanto está sobre um; com o painel aberto, os anúncios ficam ocultos |

## Onde aparecem

| Página | Espaços |
| --- | --- |
| Início e calculadoras | Um depois da introdução (no início, depois dos ladrilhos) e um no fim |
| Guias com 600 palavras ou mais | Um entre seções, perto do meio, e um no fim |
| Guias curtos, glossário e "Como calculamos" | Um no fim |
| Contato, sobre, termos, privacidade, cookies, licenças, lista de guias, assistente e 404 | Nenhum |

| Espaço | Celular | Computador |
| --- | --- | --- |
| Topo e meio | 320 × 100 | 728 × 90 |
| Fim | 300 × 250 | 300 × 250 |

## Aviso e escolha

| Item | Como é |
| --- | --- |
| Onde | No topo da página, sem cobrir nada. Aparece antes da primeira pintura, para a página não pular |
| Para quem | Fuso horário da América e, em seguida, país confirmado pelo Cloudflare |
| Opções | "Aceitar", "Recusar" e "Personalizar", com o mesmo visual |
| Cookie | `calculanf-anuncios`: `personalizados`, `nao-personalizados` ou `recusado`, por 6 meses |
| Quando vale | Na hora, com uma recarga. Se a pessoa já digitou algo na página, a partir da próxima |
| Mudar de ideia | "Preferências de anúncios", no rodapé e na página de cookies. Recusar apaga os cookies de anúncio do nosso domínio |

## Peças

| Arquivo | O que faz |
| --- | --- |
| `src/lib/anuncios.ts` | Liga e desliga, páginas, medidas, cookie e países (com testes) |
| `public/ads.txt` e a meta tag `google-adsense-account` | Dizem ao AdSense quem é o editor. Não carregam nada nem criam cookie |
| `src/components/Anuncio.astro` | O espaço reservado, com o rótulo "Publicidade" |
| `src/components/AvisoAnuncios.astro` | O aviso e a decisão antes da primeira pintura |
| `src/components/anuncios.ts` | Botões do aviso, criação dos anúncios e a Continha |
| `src/lib/anuncios-estado.ts` | O que cada montagem usa: desligado, ligado ou editor falso de teste |
| `workers/paginas.ts` | A política de segurança de quem aceitou ([`seguranca.md`](seguranca.md)). Ainda sem rotas, portanto sem tráfego |
| `scripts/build-anuncios.ts` | Monta em `dist-anuncios/` uma cópia só de teste, com anúncios ligados e editor falso |
| `e2e/anuncios.spec.ts` | Testes no navegador, com um Google falso |

## Textos de privacidade

Os textos mudam junto com a chave dos anúncios. Com ela desligada, o site mostra os de sempre.

| Texto | Onde editar |
| --- | --- |
| Frases curtas (capa, calculadoras, rodapé, menu, Sobre, Como calculamos, Continha) | `src/lib/textos-privacidade.ts` |
| Privacidade, cookies e termos | As próprias páginas em `src/pages/`, nos trechos com `ANUNCIOS_ATIVOS` |
| Resposta da Continha sobre privacidade | `src/assistente/base.json`: muda no PR que liga os anúncios, com aprovação do dono |

O teste `e2e/anuncios-textos.spec.ts` lê as páginas prontas e falha se, com anúncios, sobrar uma
promessa que deixou de valer.

## Ligar e desligar

`SITE.ligados`, em `src/lib/anuncios.ts`. Para ligar, também é preciso preencher os blocos em `ADSENSE` e ativar as rotas de `wrangler.paginas.toml`: sem o Worker, a política de segurança do site bloqueia o Google. Para desligar tudo, volte para `false` e publique.
