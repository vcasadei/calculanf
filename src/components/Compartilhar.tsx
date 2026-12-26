/** Share buttons shared by the results of the simulators. */
import type { JSX } from 'preact';
import { calculadoraDaPagina, registrar } from '../lib/medicao.ts';
import { useState } from 'preact/hooks';

/**
 * The share buttons of a result: print, copy the summary, WhatsApp, e-mail, save a .txt and copy the link.
 * @param props - The summary text, the link with the answers and the e-mail subject.
 * @returns The buttons and a status line.
 */
export default function Compartilhar({ texto, link, assunto }: { texto: string; link: string; assunto: string }): JSX.Element {
  const [status, setStatus] = useState('');
  const copiar = async (o: string, msg: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(o);
      setStatus(msg);
    } catch {
      setStatus('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  };
  const salvar = (): void => {
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `calculanf-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const medir = (acao: string): void => { registrar('compartilhar', { calculadora: calculadoraDaPagina(location.pathname), acao }); };
  return (
    <div class="compartilhar">
      <button type="button" class="botao-sec" onClick={() => { medir('imprimir'); window.print(); }}>Imprimir ou PDF</button>
      <button type="button" class="botao-sec" onClick={() => { medir('copiar'); void copiar(texto, 'Resumo copiado.'); }}>Copiar resumo</button>
      <a class="botao-sec" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener" onClick={() => { medir('whatsapp'); }}>WhatsApp</a>
      <a class="botao-sec" href={`mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`} onClick={() => { medir('email'); }}>E-mail</a>
      <button type="button" class="botao-sec" onClick={() => { medir('salvar'); salvar(); }}>Salvar .txt</button>
      <button type="button" class="botao-sec" onClick={() => { medir('link'); void copiar(link, 'Link copiado: quem abrir vê o mesmo cálculo.'); }}>Copiar link</button>
      <p class="compartilhar__dica">Use "Copiar link" para compartilhar: o endereço no navegador não leva as suas respostas.</p>
      <p role="status" class="compartilhar__status">{status}</p>
    </div>
  );
}
