# Identidade visual

Change `add-brand-identity`. As opções podem ser vistas no canvas "CalculaNF — opções de identidade visual" no Claude (link no PR). Os arquivos `.dc.html` são a fonte das pranchas do canvas, não código do site.

## v2 — Caderneta & Recibo (em revisão)

Refinamento a partir do retorno da v1: fugir do visual padrão, logo de recibo com R$, paleta do Troco com o lima de marca-texto, serifa sofisticada, formas geométricas com cantos cortados, vidro e grade estilo Metro, e objetos físicos.

| Prancha | O que mostra |
|---|---|
| [1 · Fundamentos](v2/V2-Fundamentos.dc.html) | 3 princípios, 4 variações de símbolo (recibo com R$ ou $), 3 assinaturas, paleta, sistema de cortes |
| [2 · Tipografia](v2/V2-Tipografia.dc.html) | 3 trios com serifa: Newsreader (recomendado), Libre Caslon, Bodoni Moda |
| [3 · Elementos](v2/V2-Elementos.dc.html) | botões ticket, etiquetas de perfil, carimbo, campos de caderneta, post-it de ajuda, aviso de canto dobrado, ladrilhos Metro da transição, régua de progresso, chave antes/depois, comprovante de CNPJ, canhotos de compartilhar |
| [4 · Caderneta](v2/V2-Caderneta.dc.html) | tela de preenchimento no desktop, com prévia do recibo imprimindo |
| [5 · Saídas](v2/V2-Recibo.dc.html) | recibo de maquininha (resumo), fita de somar (memória de cálculo) e nota da simulação (para imprimir) |
| [6 · Celular](v2/V2-Celular.dc.html) | assistente, resultado e tema escuro |

### Princípios

1. **Coisas que existem:** caderneta para preencher; recibo, fita e nota para sair; carimbo, etiqueta, post-it e canhoto como peças de interface.
2. **Cortes, não curvas:** nada arredondado. Cantos chanfrados com ângulos e tamanhos diferentes (Nota, Ticket, Etiqueta, Selo, Dobra).
3. **Vidro sobre grade:** painéis de vidro fosco sobre o fundo de símbolos; ladrilhos chapados e tipografia grande, herança do Metro.

### Cores

| Nome | Hex | Uso |
|---|---|---|
| Ameixa | `#2A1E3B` | texto, marca, botões |
| Ameixa noite | `#171221` | fundo do tema escuro |
| Coral | `#E0583A` | carimbos, margem da caderneta, áreas grandes |
| Coral escuro | `#B8432A` | links e números pequenos (contraste AA) |
| Lima | `#D4FF3A` | marca-texto e foco; nunca fundo de texto longo |
| Papel | `#FFFDF8` / `#F4EEE8` | recibo e caderneta / fundo |
| Pastéis do fundo | `#FFC9B5` `#CDBEF0` `#9FC4F5` `#FFE98A` `#B7EBD2` | símbolos do parallax, perfis, ladrilhos |

### Fundo parallax

Símbolos com serifa (R$, %, §, ¢, ½, ‰, №, =, ÷, ×), alternando redondo e itálico, nos pastéis e no lima, em 3 profundidades: pequenos e nítidos na frente, grandes e desfocados atrás. Ficam parados com "reduzir movimento".

### Pontos para decidir

- Qual símbolo (A, B, C ou D) e qual assinatura.
- Qual trio de fontes.
- Quais elementos físicos ficam: cada um custa manutenção e precisa funcionar bem no celular.
- Os valores das telas são ilustrativos; o símbolo final será desenhado em curvas, sem depender de fonte.

## v1 (descartada)

[A — Conta Clara](v1/Opcao-A.dc.html), [B — Troco](v1/Opcao-B.dc.html), [C — Nota Digital](v1/Opcao-C.dc.html). Retorno: visual padrão demais. Da v1 ficaram a paleta do Troco e o lima da C.
