# Assistente e Continha

A Continha é a mascote do site: uma calculadora de mesa com impressora. Ela flutua no canto de todas as páginas e
abre o assistente num painel. Em `/assistente` ela fica ao lado da conversa completa.

O assistente indica a calculadora certa e responde dúvidas **só** com textos revisados, sempre com a fonte.
Ele também entende uma frase sobre a empresa ("sou programador e faturo 15 mil por mês"), mostra o recibo
"Entendi" e preenche o simulador. Não usa modelo de IA: tudo são regras e listas revisadas.

| Página do assistente | Continha num simulador |
| --- | --- |
| ![Assistente com as opções de início](imagens/assistente.jpg) | ![Continha respondendo o que é fator R, com os valores da página e a fonte](imagens/continha.jpg) |

O botão "Encontrou um problema?" abre o relato de erro, que vira uma issue pública sem dados pessoais:

![Folha de relato de erro](imagens/relatar-erro.jpg)

## Regras que não se negociam

| Regra | Como é garantida |
| --- | --- |
| Nunca inventa | A resposta é o texto de uma entrada revisada. Sem entrada, ela diz "Não encontrei" e indica o glossário e os guias |
| Avisar de erro ou pedir resposta | Toda resposta da base tem "Resposta errada? Avise a gente", e o "não encontrei" tem "Pedir esta resposta". Os dois abrem o relato de "Encontrou um problema?" já preenchido com a pergunta, a entrada usada e a versão da base. A pessoa completa e envia; nada sai antes disso (`src/lib/pedir-relato.ts`) |
| Sempre mostra a referência | Toda resposta mostra a fonte com link. Fontes de fora do site mostram também o **trecho literal**, entre aspas, e as datas de publicação e de consulta |
| Nada além do trecho | `src/assistente/conferencia.ts` reprova a resposta que cite número, percentual, ano ou mês fora do trecho (teste `base.test.ts`) |
| Só o que o dono revisou | Rascunhos ficam em `rascunhos.json`, que o site não carrega. A base publicada só aceita `revisado: true` |
| Valores da página só citados | A Continha repete o que a pessoa preencheu, como a página mostra. Quem calcula é o motor |
| Nada sai do navegador | O contexto da página fica só na memória (`src/lib/contexto-pagina.ts`) e some ao sair da página |
| A frase fica no navegador | A frase digitada fica só no estado do componente: não vai para a URL, o armazenamento, a rede nem a medição. Só as respostas confirmadas vão para o fragmento da URL, como na triagem. Teste com marcador em `e2e/continha-recibo.spec.ts` |
| A única exceção | O "Avise a gente" do "Não entendi" põe a frase no relato de erro. A pessoa vê e pode editar o texto, e nada é enviado antes de ela apertar enviar (aprovado pelo dono em 23/12/2026) |
| Nada preenchido sem confirmação | O recibo mostra cada campo com o rótulo do simulador, o valor, as palavras de onde veio e a conta, se houve. Só "Preencher" muda o formulário |
| Nunca adivinha | Dois valores diferentes para o mesmo campo, período faltando, cidade com nome repetido em outros estados ou dois simuladores possíveis viram pergunta. Sem nada reconhecido: "Não entendi" e a primeira pergunta da triagem |
| Só converte, não calcula | As únicas contas são mês × 12, ano ÷ 12 e margem × faturamento = lucro, sempre mostradas no recibo. O resultado é do motor |

## Partes

| Parte | Arquivo | O que faz |
| --- | --- | --- |
| Triagem | `src/assistente/triagem.ts` | Pergunta o que a pessoa quer fazer e abre o simulador certo, já preenchido, no modo "uma pergunta por vez" |
| Base revisada | `src/assistente/base.json` | Entradas com perguntas, resposta, trecho, fonte e, se for o caso, `usa` (ids das perguntas da página que a resposta cita) |
| Rascunhos | `src/assistente/rascunhos.json` | Entradas tiradas de fontes oficiais, já conferidas, esperando a revisão do dono |
| Busca | `src/assistente/busca.ts` | Palavras sem acento e sem palavras vazias; cada palavra da pergunta pesa mais quanto mais rara for na base; a entrada pontua a fração do peso que cobre (+1 se a pergunta for igual a uma das dela). Abaixo de 0,6: "não encontrei". Empate: vale a entrada mais antiga |
| Sugestões | `src/assistente/sugestoes.ts` | Perguntas oferecidas em cada página e, na calculadora preenchida, "O que eu preenchi nesta página?" |
| Estados | `src/assistente/continha.ts` | Seis estados, três animações cada; sorteia uma e nunca repete a última |
| Desenho | `src/components/continha/desenho.ts` e `.css` | SVG e as 18 animações, gerados do canvas de design. Com "reduzir movimento", só a pose parada |
| Mascote | `src/components/continha/Continha.tsx` | Botão no canto, painel, dica de 6 s uma vez por visita (início e calculadoras). No celular, aparece só o topo e o painel sobe de baixo |
| Contexto | `src/lib/contexto-pagina.ts` | Os simuladores publicam as respostas válidas, com o rótulo e o texto da página; `pedirPreenchimento` leva as respostas do recibo ao simulador aberto |

## Entender uma frase

Exemplos com imagens: [Cenários da Continha](assistente-cenarios.md) (24 frases, cada uma também um teste de ponta a ponta; a página é escrita por `node scripts/cenarios-doc.ts` e as imagens por `CAPTURAR=1 npx playwright test e2e/cenarios-continha.spec.ts --project=desktop`).

Tudo fica em `src/assistente/entendimento/`, em módulos pequenos e puros. O módulo só é baixado quando a pessoa
envia uma frase.

| Etapa | Arquivo | O que faz |
| --- | --- | --- |
| Texto | `texto.ts` | Tokens sem acento e em minúsculas, com a posição na frase original |
| Valores | `valores.ts` | "20 mil", "15k", "R$ 1.200.000,00", "um milhão e meio", "30%", em decimal exato |
| Medida e período | `contexto.ts` | Liga cada valor ao gatilho do seu trecho (faturo, "fat", vendi, compro, pró-labore, folha, lucro, prejuízo, margem) e ao período escrito ao lado dele ("por mês", "este mês", "no ano passado", "em maio", "nos 12 meses"); sem período, herda o único período da frase. Valor sem gatilho só herda a medida da frase se ela veio antes dele |
| Negócio | `negocio.ts` + `src/assistente/palavras.json` | O ramo pelo termo mais longo da lista revisada, o regime atual, "presumido ou real", empresa nova, clientes e se a frase fala da própria empresa |
| Lugar | `lugares.ts` + `municipios.json` | Sigla de estado em maiúsculas, ou minúscula depois de "estado de"/"interior de"; nome de estado ou cidade logo depois de "em", "de", "no", "na", "moro em" (depois de "de" solto, cidade de uma palavra só com maiúscula ou com "sou de", "morador de": "vendas de pimenta" não é Pimenta, MG); nomes de mês nunca são lugar; apelidos da lista revisada. O `municipios.json` (5.572 municípios) só é baixado quando a frase pode citar um lugar |
| Simulador | `escolha.ts` | Produto ("quanto de imposto tem na pizza", "imposto na venda de livros", até duas palavras) → itens; os dois regimes na mesma frase contam como Presumido x Real; acima do limite do Simples → empresas; Presumido x Real → empresas; anos da transição ou "reforma" → comparativo; pró-labore → PME; dois possíveis → pergunta |
| Recibo | `recibo.ts` | Cada fato vira o campo do simulador escolhido, com os rótulos e as opções dele, as conversões e os conflitos |
| Tudo junto | `entender.ts` | Pergunta da base, "Não entendi", pergunta, itens ou recibo |
| No navegador | `navegador.ts` | Dados oficiais, limite do Simples em vigor, download dos municípios e a URL do simulador preenchido |
| Tela | `src/components/assistente/ReciboContinha.tsx` | O recibo: linhas editáveis, "Tirar", "antes → depois", "Preencher" e "Cancelar" |

| Onde a pessoa está | O que "Preencher" faz |
| --- | --- |
| No simulador escolhido | Preenche o formulário aberto; as respostas que a frase não cita ficam. Se falta alguma, ele passa para "uma pergunta por vez" |
| Em outra página | Abre o simulador escolhido já preenchido pelo fragmento da URL, em "uma pergunta por vez" quando falta resposta |
| Pergunta de produto | Oferece a calculadora de itens com a busca (`#busca=geladeira`) |

O corpus (`src/assistente/entendimento/corpus.json`, 437 frases) prende esse comportamento: cada frase tem o resultado esperado e etiquetas da lista fechada em `scripts/lib/corpus-continha.ts`. `corpus.test.ts` falha se uma mudança de regra muda o resultado de uma frase, se falta frase para alguma etiqueta ou resultado, ou se a frase de 300 caracteres passa de 20 ms.

| Passo | Comando |
| --- | --- |
| 1. Rascunho | Modelo local escreve frases em JSONL (`frase`, `etiquetas`) |
| 2. Resultado atual | `node scripts/corpus-continha.ts revisar <rascunho.jsonl> <saida.jsonl>` (precisa de `data/calculadora.db`) |
| 3. Revisão | Linha por linha: aceitar o resultado, corrigir a regra (só erro claro de leitura) ou tirar a frase |
| 4. Juntar | `node scripts/corpus-continha.ts juntar <revisado.jsonl>` (troca a frase igual que já existir) |

A lista de palavras se revisa como a base: `docs/assistente-palavras.md`, gerada por
`node scripts/assistente-palavras.ts tabela`, e `aprovar <id>` para mover um rascunho para a lista usada.

## Estados da Continha

| Estado | Quando | Animações |
| --- | --- | --- |
| Pronta | Parada no canto; anima 6 s e descansa, de novo a cada 20 s | A1 pisca e balança · A2 olha a página · A3 gira o carretel |
| Digitando | Uma escolha da triagem | B1 conta no visor · B2 teclas em onda · B3 contador |
| Imprimindo | A triagem indicou o simulador, ou o recibo "Entendi" saiu | C1 bobina sobe · C2 imprime aos trancos · C3 a nota voa |
| Pensando | Logo depois da pergunta | D1 pontinhos · D2 ampulheta · D3 barra |
| Achei | Resposta da base | E1 carimbo OK · E2 pulinho · E3 visto e estrelas |
| Não sei | Sem resposta revisada | F1 "E" de erro · F2 balança "não" · F3 "?" e gotinha |

## Como revisar e aprovar rascunhos

| Passo | Comando ou ação |
| --- | --- |
| 1. Ver a tabela | `docs/assistente-base.md` (gerada por `node scripts/assistente-base.ts tabela`) |
| 2. Aprovar | `node scripts/assistente-base.ts aprovar <id> [<id>...]`: move para `base.json` com `revisado: true` e refaz a tabela |
| 3. Conferir | `npm run test:coverage` (o teste da base confere trecho, fonte e datas) |
| 4. Versão | Mude a `versao` de `base.json` |

## Como os rascunhos são feitos

| Etapa | Onde | Detalhe |
| --- | --- | --- |
| Fontes | Fora do repositório | Perguntas e respostas da Fazenda (2023), cartilha da CBS e página da reforma da Receita, FAQ e matérias do Sebrae |
| Redação | Modelo local, sem acesso à internet nem ao shell | Para cada pergunta: 6 a 10 jeitos de perguntar, resposta de até 3 frases e o trecho copiado da fonte |
| Conferência | Script | Reprova trecho que não está na fonte e resposta com número ou data fora do trecho |
| Revisão | Dono | Lê resposta e trecho lado a lado e aprova pelo id |

## Fases seguintes

| Fase | O que muda | Depende de |
| --- | --- | --- |
| 2 | Busca por significado (modelo de embeddings no navegador) no lugar de `buscar` | Aprovação da dependência |
| 3 | Resposta reescrita por um modelo pequeno, só com os trechos encontrados | Aprovação da dependência; WebGPU |
