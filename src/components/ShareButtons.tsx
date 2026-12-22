/**
 * ShareButtons — Preact component with buttons for print, copy,
 * WhatsApp, e-mail, share link, and save (TXT download).
 *
 * Task 7.1-7.8.
 */

import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import './ShareButtons.css';

export interface ShareData {
  /** Result summary text. */
  summary: string;
  /** Calculation steps text. */
  steps: string;
  /** Legal basis text. */
  legal: string;
  /** Site URL for sharing. */
  siteUrl: string;
  /** Brand name for attribution. */
  brand: string;
}

interface Props {
  data: ShareData;
  /** Current form values for share link encoding. */
  formValues?: Record<string, string>;
  /** CNPJ value to optionally include in share link. */
  cnpj?: string;
}

const BRAND = 'CalculaNF';
const DISCLAIMER = 'Conteúdo educativo. Não substitui orientação de profissional qualificado.';

/**
 * Encode form values as a hash-fragment query string.
 * @param values - Record of field name to value.
 * @param includeCnpj - Whether to include the CNPJ.
 * @param cnpj - CNPJ value to include.
 * @returns Hash-fragment string like "#ibs=1.5&cbs=1.5".
 */
function encodeShareLink(
  values: Record<string, string> = {},
  includeCnpj: boolean = true,
  cnpj?: string,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) {
      params.set(key, value);
    }
  }
  if (includeCnpj && cnpj) {
    params.set('cnpj', cnpj);
  }
  const hash = params.toString();
  return hash ? `#${hash}` : '';
}

/**
 * Decode form values from a hash-fragment query string.
 * @param hash - Hash fragment (with or without #).
 * @returns Record of field name to value.
 */
export function decodeShareLink(hash: string): Record<string, string> {
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!clean) return {};
  const params = new URLSearchParams(clean);
  const result: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    result[key] = value;
  }
  return result;
}

/**
 * ShareButtons — renders share action buttons.
 */
export default function ShareButtons({ data, formValues, cnpj }: Props): JSX.Element {
  const [showCnpjOptOut, setShowCnpjOptOut] = useState(false);
  const [includeCnpj, setIncludeCnpj] = useState(true);

  /**
   * Trigger the browser print dialog.
   */
  const handlePrint = (): void => {
    window.print();
  };

  /**
   * Copy the result summary to the clipboard.
   */
  const handleCopy = async (): Promise<void> => {
    const text = `${BRAND} — ${data.siteUrl}\n${DISCLAIMER}\n\n${data.summary}\n\n${data.steps}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  /**
   * Open WhatsApp with a pre-filled message.
   */
  const handleWhatsApp = (): void => {
    const text = `${BRAND} — ${data.siteUrl}\n${DISCLAIMER}\n\n${data.summary}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
  };

  /**
   * Open the default e-mail client with a pre-filled message.
   */
  const handleEmail = (): void => {
    const subject = encodeURIComponent('Cálculo CalculaNF');
    const body = encodeURIComponent(
      `${BRAND} — ${data.siteUrl}\n${DISCLAIMER}\n\n${data.summary}`,
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  /**
   * Generate and copy a shareable URL.
   */
  const handleShareLink = (): void => {
    if (cnpj && !includeCnpj) {
      setShowCnpjOptOut(true);
      return;
    }
    const hash = encodeShareLink(formValues, includeCnpj, cnpj);
    const url = `${data.siteUrl}${hash}`;
    navigator.clipboard.writeText(url).catch(() => {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setShowCnpjOptOut(false);
  };

  /**
   * Download the result as a plain-text file.
   */
  const handleSave = (): void => {
    const today = new Date().toISOString().slice(0, 10);
    const filename = `calculanf-${today}.txt`;
    const content = `${BRAND} — ${data.siteUrl}\n${DISCLAIMER}\n\n=== RESULTADO ===\n${data.summary}\n\n=== CÁLCULO ===\n${data.steps}\n\n=== BASE LEGAL ===\n${data.legal}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Render nothing but side-effects; buttons are injected via slots.
  return (
    <div class="share-buttons">
      <button class="share-btn share-btn--print" onClick={handlePrint} title="Imprimir">
        🖨️
      </button>
      <button class="share-btn share-btn--copy" onClick={handleCopy} title="Copiar">
        📋
      </button>
      <button class="share-btn share-btn--whatsapp" onClick={handleWhatsApp} title="WhatsApp">
        💬
      </button>
      <button class="share-btn share-btn--email" onClick={handleEmail} title="E-mail">
        ✉️
      </button>
      <button
        class="share-btn share-btn--link"
        onClick={handleShareLink}
        title="Link compartilhável"
      >
        🔗
      </button>
      <button class="share-btn share-btn--save" onClick={handleSave} title="Salvar">
        💾
      </button>

      {showCnpjOptOut && (
        <div class="share-cnpj-optout">
          <label>
            <input
              type="checkbox"
              checked={includeCnpj}
              onChange={(e) => setIncludeCnpj((e.target as HTMLInputElement).checked)}
            />
            Incluir CNPJ no link
          </label>
          <button onClick={handleShareLink}>Gerar link</button>
          <button class="share-cancel" onClick={() => setShowCnpjOptOut(false)}>Cancelar</button>
        </div>
      )}
    </div>
  );
}
