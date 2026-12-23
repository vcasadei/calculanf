# Assistente e Continha

A Continha é a mascote do site: uma calculadora de mesa com impressora. Ela flutua no canto de todas as páginas e
abre o assistente num painel. Em `/assistente` ela fica ao lado da conversa completa.

O assistente indica a calculadora certa e responde dúvidas **só** com textos revisados, sempre com a fonte.
Não usa modelo de IA.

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
| Contexto | `src/lib/contexto-pagina.ts` | Os simuladores publicam as respostas válidas, com o rótulo e o texto da página |

## Estados da Continha

| Estado | Quando | Animações |
| --- | --- | --- |
| Pronta | Parada no canto; anima 6 s e descansa, de novo a cada 20 s | A1 pisca e balança · A2 olha a página · A3 gira o carretel |
| Digitando | Uma escolha da triagem | B1 conta no visor · B2 teclas em onda · B3 contador |
| Imprimindo | A triagem indicou o simulador | C1 bobina sobe · C2 imprime aos trancos · C3 a nota voa |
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
