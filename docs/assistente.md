# Assistente (fase 1)

Página `/assistente`. Indica a calculadora certa e responde dúvidas **só** com textos revisados do site. Não usa modelo de IA nesta fase.

| Parte | Arquivo | O que faz |
| --- | --- | --- |
| Triagem | `src/assistente/triagem.ts` | Pergunta o que a pessoa quer fazer. No caminho PME, pergunta o perfil e o faturamento e abre `/simulador-pme?modo=assistente#perfil=…&receita=…` |
| Base revisada | `src/assistente/base.json` | Perguntas e respostas copiadas dos textos do site, cada uma com o link da página de origem |
| Busca | `src/assistente/busca.ts` | Palavras sem acento e sem palavras vazias; cada palavra em comum vale mais quanto mais rara for na base. Abaixo de 1,5 ponto, responde "não encontrei" |
| Tela | `src/components/assistente/` | Conversa em estado local; nada é enviado nem guardado |
| Modo "uma pergunta por vez" | `src/components/simulador/Simulador.tsx` | `?modo=assistente` abre o simulador nesse modo, na primeira pergunta sem resposta |

## Como acrescentar uma resposta

1. Copie o texto de uma página do site (não escreva de memória).
2. Acrescente uma entrada em `base.json` com `id`, `perguntas`, `palavras`, `resposta` e `fonte`.
3. Acrescente a pergunta e o `id` esperado na lista `CASOS` de `busca.test.ts`.
4. Mude a `versao` da base.

## Fases seguintes

| Fase | O que muda | Depende de |
| --- | --- | --- |
| 2 | Busca por significado (modelo de embeddings no navegador) no lugar de `buscar` | Aprovação da dependência |
| 3 | Resposta reescrita por um modelo pequeno, só com os trechos encontrados | Aprovação da dependência; WebGPU |
