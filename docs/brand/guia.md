# Guia de marca e interface

Definições de design da CalculaNF, tiradas da direção v2 aprovada no canvas ("Caderneta & Recibo"). As pranchas estão em [`v2/`](v2/) e o resumo das decisões no [README](README.md). Este guia é o que a implementação (`add-site-shell` e os simuladores) deve seguir.

## Ideia central

Uma mesa de trabalho com papéis de verdade. O formulário é uma prancheta; o resultado sai como recibo de maquininha, fita de somar ou nota da simulação; ajuda é post-it; escolha rápida é ficha pautada; aviso é pedaço de fita. Nada de caixa arredondada genérica.

Três regras:

1. **Coisas que existem:** cada peça da interface imita um objeto de escritório, mas continua parecendo o que é: botão parece botão, link parece link.
2. **Cortes, não curvas:** nenhum canto arredondado. Cantos chanfrados, trapézios, bordas rasgadas, lascas e fitas.
3. **Vidro sobre a mesa:** barras e painéis de navegação em vidro fosco; o resto é papel.

## Logo e assinatura

### Arquivos

| Arquivo | Uso |
|---|---|
| [`public/logo.svg`](../public/logo.svg) | Símbolo puro (240×320). Usar em áreas grandes onde o símbolo é o foco. |
| [`public/logo-wordmark.svg`](../public/logo-wordmark.svg) | Wordmark claro. Fundo claro (papel `#FFFDF8` ou mesa `#F4EEE8`). |
| [`public/logo-wordmark-dark.svg`](../public/logo-wordmark-dark.svg) | Wordmark escuro. Fundo escuro (preto `#000000` ou cartão-noite `#1C1727`). |
| [`public/logo-symbol.svg`](../public/logo-symbol.svg) | Símbolo simplificado (64×64 viewBox). Favicon, ícone de app, avatar. |

### Regras de uso

- **Espaço livre:** manter um espaço mínimo igual à altura do "NF" ao redor de todo o logo. Nada pode entrar nesse espaço.
- **Tamanho mínimo:** 24 px de altura para o wordmark; 16×16 px para o símbolo puro.
- **Fundo:** nunca sobre cores que confundam o contorno do recibo. Usar apenas papel, mesa, preto ou cartão-noite.
- **Nunca:** distorcer (esticar ou comprimir), mudar as cores, adicionar sombra ou contorno externo, girar, ou usar sobre fotos sem contraste suficiente.
- **Sempre:** manter as proporções originais e as cores documentadas nesta página.

### Símbolo

O recibo vazado (contorno), com "R$" sobre uma faixa lima de marca-texto e um pontilhado embaixo. Funciona sozinho como ícone do app, favicon e avatar.

### Assinatura

Símbolo + "Calcula" em Newsreader 500 + "NF" em Newsreader 700, sem itálico.
  - Claro: tinta ameixa `#2A1E3B`, "NF" em terracota `#B8432A`.
  - Escuro: tinta `#F3EEF8`, "NF" em coral claro `#FF7A57`. O terracota tem pouco contraste no preto.
- **Subtítulo:** frase curta de ação, como "Calcule seu novo imposto".

## Cores

| Token | Hex | Uso |
|---|---|---|
| `ameixa` | `#2A1E3B` | texto, marca, botão principal |
| `ameixa-noite` | `#171221` | texto sobre lima no escuro |
| `terracota` | `#B8432A` | links, "NF", números pequenos em destaque, botão de ação destrutiva |
| `coral` | `#E0583A` | carimbos, margem da folha pautada, sublinhado de link, áreas grandes |
| `coral-claro` | `#FF7A57` | "NF" e links no tema escuro |
| `lima` | `#D4FF3A` | marca-texto, item ativo, foco; nunca fundo de texto longo |
| `papel` | `#FFFDF8` | folhas, recibos, modais |
| `mesa` | `#F4EEE8` | fundo da página no claro |
| `tinta-suave` | `#54486A` | textos secundários |
| `pasteis` | `#FFC9B5` `#CDBEF0` `#9FC4F5` `#FFE98A` `#B7EBD2` | símbolos do fundo, etiquetas de perfil, ladrilhos |
| `preto` | `#000000` | fundo da página no escuro (OLED) |
| `cartao-noite` | `#1C1727` | papel cartão escuro |
| `kraft-noite` | `#2E2618` | bilhete kraft no escuro, aviso de erro |

### Contraste medido (WCAG)

| Texto sobre fundo | Razão | AA texto normal (4,5) |
|---|---|---|
| ameixa sobre papel | 15,3 | sim |
| ameixa sobre mesa | 13,5 | sim |
| terracota sobre papel | 5,3 | sim |
| terracota sobre mesa | 4,7 | sim |
| tinta-suave sobre papel | 8,2 | sim |
| ameixa sobre lima | 13,5 | sim |
| ameixa sobre pastéis | 9,1 a 12,8 | sim |
| papel sobre terracota (botão destrutivo) | 5,3 | sim |
| `#F3EEF8` sobre preto | 18,4 | sim |
| `#F3EEF8` sobre cartão-noite | 15,3 | sim |
| coral-claro sobre preto | 8,2 | sim |
| lima sobre preto | 18,2 | sim |
| creme `#F1E6CC` sobre kraft-noite | 12,0 | sim |
| **coral sobre papel** | **3,7** | **não**: coral só em carimbo grande, sublinhado e decoração |
| **ameixa sobre coral** | **4,2** | **não**: em fundo coral, só texto grande (24 px, ou 19 px em negrito) |
| preto sobre coral | 5,6 | sim: texto pequeno em fundo coral deve ser preto |

## Tipografia

| Papel | Fonte | Uso |
|---|---|---|
| Títulos e valores | Newsreader (500, itálico 400 para ênfase) | títulos, valores grandes, assinatura |
| Interface | Public Sans (400 a 700) | rótulos, botões, textos |
| Números de recibo | IBM Plex Mono (400 a 600) | recibo, fita de somar, campos numéricos |

Escala base: 12 (rótulo, caixa-alta com espaçamento 0,14em), 14, 16, 20, 26, 32, 44, 56. As três fontes têm licença SIL OFL e serão servidas pelo próprio site, sem chamar serviço de fontes.

## Cortes

- **Forma irregular:** cada botão tem um corte irregular, sorteado pelo texto entre seis formas (`--forma-1` a `--forma-6`); botões vizinhos nunca repetem a forma (dono, 22/12/2026).
- **Trapézio:** item ativo do menu.
- **Rasgado:** base de folhas, notas e cartões. Cada folha tem um rasgo diferente: suave, arredondado, serrilhado, grande, com mordida ou inclinado.
- **Lasca:** cantos cortados de painéis.
- **Fita:** bordas irregulares de durex e de avisos.
- **Etiqueta:** perfis e dicas curtas de botões de ícone.
- Não usar: "nota" e "dobra" (canto dobrado).

## Papel e textura

- Textura sempre sutil e **atrás** do texto, nunca por cima.
- Vinco e amassado são da **folha inteira**: a dobra atravessa as caixas que estiverem no caminho. Peças dentro da folha não têm vinco próprio.
- Cada folha sorteia posição, ângulo e força do vinco; algumas ficam quase lisas.
- Pintinhas de papel reciclado esparsas e claras.
- Fundo da página quase liso: pontos raros, a 50–90 px, e uma fibra quase invisível.

## Componentes

- **Botão principal:** forma irregular ameixa com texto papel, 48 px de altura.
- **Botão secundário:** contorno ameixa de 1,5 px na mesma forma irregular, sem preenchimento.
- **Botão destrutivo:** forma irregular terracota com texto papel.
- **Formulário:** prancheta de acrílico com prendedor de metal e a folha das perguntas presa nela; o resultado vem numa folha à parte.
- **Link:** sempre sublinhado com traço coral de 2 px; nunca só pela cor.
- **Campo:** linha de caderno (borda inferior de 2 px), números em IBM Plex Mono; o "?" de ajuda é um quadradinho chanfrado ao lado do rótulo.
- **Ajuda do campo (tooltip):** post-it amarelo com ponta apontando para o "?", título em serifa, explicação com exemplo e links "Ver no glossário" e "Não sei". Abre ao lado do campo, sem cobri-lo; uma por vez.
- **Dica de botão de ícone:** etiqueta ameixa curta pendurada no botão.
- **"Não sei" (popover):** ficha pautada com margem coral e até três caminhos. No celular vira folha de baixo picotada (bottom sheet) com alça.
- **Modal:** folha arrancada do bloco (topo rasgado) sobre a mesa embaçada e escurecida, com botão de fechar quadrado. A confirmação de ação destrutiva é um recibo térmico com carimbo "ATENÇÃO", e não fecha ao tocar fora.
- **Aviso (toast):** pedaço de fita na parte de baixo, sem cobrir o botão principal.
  - Sucesso: fita lima, some em 5 s.
  - Informação: fita lilás, com "Desfazer" quando couber.
  - Erro: fita kraft, fica até ser fechada e diz o que fazer em seguida.
- **Menu do celular:** botão de três traços desiguais. Abre um painel de altura inteira pela direita: o "Sumário" do caderno com itens numerados (01 a 05) em serifa grande, item atual com marca-texto, abas de fichário coloridas saindo da borda. Embaixo, a escolha Claro/Escuro/Auto, os links Contato, Privacidade e Termos e "calculanf.com.br · sem cadastro, sem coleta de dados".
- **Compartilhar:** Imprimir, Copiar, WhatsApp (com o logo do WhatsApp) e E-mail.

## Saídas

- **Recibo de maquininha:** resumo em papel térmico, levemente torto, com bordas rasgadas.
- **Fita de somar:** memória de cálculo, conta por conta.
- **Nota da simulação:** saída preferida, para imprimir ou mandar ao contador, com caixas coloridas para os destaques.
- Toda saída mostra "CalculaNF" e "calculanf.com.br", para que um screenshot sempre mostre a origem.

## Tema escuro

A mesa à noite sob um abajur:
- fundo preto puro (OLED) com um brilho quente fraco vindo de cima;
- papel cartão escuro com borda rasgada, fibras claras e uma borda de luz no topo, cada cartão levemente torto;
- abas de pasta para alternar visões, a ativa em lima;
- bilhete kraft escuro preso com durex para leituras e avisos;
- lima como destaque principal.

## Impressão

Mantém logo, cores, fontes e cortes. Tira o que só existe na tela: vincos, pintinhas, texturas, sombras, inclinações, vidro e símbolos do fundo. Cada página impressa mostra "calculanf.com.br", a data de impressão, a fonte dos dados (calculadora oficial RTC da Receita Federal e a versão dos dados) e o aviso de simulação educativa, sem valor fiscal.

## Fundo parallax

Símbolos com serifa (R$, %, §, ¢, ½, ‰, №, =, ÷, ×), alternando redondo e itálico, nos pastéis e no lima, em 3 profundidades: pequenos e nítidos na frente, grandes e desfocados atrás. Parados quando o sistema pede menos movimento; fora da impressão.
