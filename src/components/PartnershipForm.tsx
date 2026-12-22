/**
 * PartnershipForm — partnership proposal form with Turnstile bot protection.
 *
 * Fields: name, organization, e-mail, message.
 * Submits to `/api/forms` via POST.
 *
 * Task 10.7.
 */

import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import './PartnershipForm.css';

const SITE_KEY = '0x4AAAAAAG7mrc2b2ug-lvlI';
const API_ENDPOINT = '/api/forms';

interface Props {
  /** Callback on successful submission. */
  onSuccess?: () => void;
}

/**
 * PartnershipForm — renders the partnership form with a Turnstile widget.
 */
export default function PartnershipForm({ onSuccess }: Props): JSX.Element {
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /**
   * Get the Turnstile token from the global turnstile object.
   */
  function getTurnstileToken(): string | null {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as Record<string, unknown>;
    if (!win['turnstile']) return null;
    const ts = win['turnstile'] as { get: (container?: string) => string | undefined };
    return ts.get() || null;
  }

  /**
   * Handle form submission.
   */
  const handleSubmit = async (e: Event): Promise<void> => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    const token = getTurnstileToken();
    if (!token) {
      setError('Por favor, aguarde a verificação de segurança.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'partnership',
          name,
          email,
          message,
          organization,
          cf_turnstile_response: token,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Falha no envio.');
      }

      setSuccess(true);
      setName('');
      setOrganization('');
      setEmail('');
      setMessage('');
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Ocorreu um erro inesperado.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form class="partnership-form" onSubmit={handleSubmit} noValidate>
      <div class="form-group">
        <label for="partnership-name">Nome</label>
        <input
          id="partnership-name"
          type="text"
          value={name}
          onChange={(e) => setName((e.target as HTMLInputElement).value)}
          required
          placeholder="Seu nome"
        />
      </div>

      <div class="form-group">
        <label for="partnership-org">Organização</label>
        <input
          id="partnership-org"
          type="text"
          value={organization}
          onChange={(e) =>
            setOrganization((e.target as HTMLInputElement).value)
          }
          placeholder="Nome da empresa ou organização"
        />
      </div>

      <div class="form-group">
        <label for="partnership-email">E-mail</label>
        <input
          id="partnership-email"
          type="email"
          value={email}
          onChange={(e) => setEmail((e.target as HTMLInputElement).value)}
          required
          placeholder="seu@email.com"
        />
      </div>

      <div class="form-group">
        <label for="partnership-message">Mensagem</label>
        <textarea
          id="partnership-message"
          value={message}
          onChange={(e) => setMessage((e.target as HTMLTextAreaElement).value)}
          required
          rows={5}
          placeholder="Descreva sua proposta de parceria..."
        />
      </div>

      {/* Turnstile widget */}
      <div
        class="cf-turnstile"
        data-sitekey={SITE_KEY}
        data-action="partnership"
      />

      {error && <div class="form-error">{error}</div>}
      {success && (
        <div class="form-success">Proposta enviada com sucesso!</div>
      )}

      <button class="form-submit" type="submit" disabled={loading}>
        {loading ? 'Enviando...' : 'Enviar proposta'}
      </button>
    </form>
  );
}
