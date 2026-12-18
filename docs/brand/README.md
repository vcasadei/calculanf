# Identidade visual — opções para escolha

Três direções para a marca **CalculaNF**, para revisão (change `add-brand-identity`). Cada opção mostra logo nos temas claro e escuro, ícone do app e favicon, paleta, tipografia, tom de voz, o fundo parallax e uma tela de exemplo no celular, clara e escura.

- **Ver as opções:** canvas "CalculaNF — opções de identidade visual" no Claude (link no PR desta revisão).
- **Fonte dos quadros:** [`opcoes/`](opcoes/) (formato do canvas de design; não é código do site).

## Resumo

| | A — Conta Clara | B — Troco | C — Nota Digital |
|---|---|---|---|
| Ideia | Confiável como um extrato, leve como um recibo | Simpático e próximo, sem jargão | Moderno e preciso, cara de ferramenta |
| Símbolo | Recibo com sinal de igual | % em bloco arredondado | Nota com canto dobrado e sinal de igual |
| Cor da interface | Marinho `#13233F` | Ameixa `#2A1E3B` | Grafite `#0F1419` |
| Destaque | Verde-dinheiro `#0F9D7A` | Coral `#E0583A` | Índigo `#4F46E5` + lima `#E4F9A8` |
| Pastéis do fundo | Menta, pêssego, lavanda, manteiga, céu | Pêssego, céu, lilás, manteiga, menta | Lima, lilás, água, manteiga, rosa |
| Tipografia | Plus Jakarta Sans | Bricolage Grotesque | Space Grotesk |
| Público em que brilha | Leigo, MEI, quem desconfia de imposto | Leigo, autônomos, redes sociais | PJ de tecnologia, contadores |
| Risco | Verde + marinho é comum em finanças | Coral pode lembrar "alerta" em valores | Pode parecer técnico demais para leigo |

## Comum às três

| Item | Regra |
|---|---|
| Fundo parallax | Símbolos R$, %, $, ¢, +, −, ÷, ×, = em 3 camadas: pequenos e nítidos na frente, grandes e desfocados atrás; cada camada se move numa velocidade; parado com "reduzir movimento" |
| Tema escuro | Mesmos pastéis, mais escuros e mais transparentes, para não brigar com o texto |
| Fontes | Licença livre (SIL OFL), hospedadas no próprio site; nenhuma chamada a serviço de fontes |
| Contraste | Texto e botões escolhidos para passar 4,5:1 (WCAG AA) nos dois temas; a cor de destaque mais clara é usada só em elementos grandes |
| Números | Algarismos tabulares para valores alinharem |

Os valores da tela de exemplo (R$ 410 a menos por mês etc.) são ilustrativos.

## Próximos passos após a escolha

1. Ajustes finos na opção escolhida (ou mistura de opções).
2. Logo final em SVG (colorido, uma cor, claro e escuro), favicon, ícones de app e imagem de compartilhamento.
3. Tokens de design (cores, tipografia, espaçamentos) para a change `add-site-shell`.
4. Guia de marca completo nesta pasta.
