/**
 * FeatureRequestForm — feature request form with Turnstile bot protection.
 *
 * Fields: name, e-mail, description.
 * Submits to `/api/forms` via POST.
 *
 * Task 10.6.
 */

import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import './FeatureRequestForm.css';

const SITE_KEY = '0x4AAAAAAG7mrc2b2ug-lvlI';
const API_ENDPOINT = '/api/forms';

interface Props {
  /** Callback on successful submission. */
  onSuccess?: () => void;
}

/**
 * FeatureRequestForm — renders the feature request form with a Turnstile widget.
 */
export default function FeatureRequestForm({ onSuccess }: Props): JSX.Element {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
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
          action: 'feature-request',
          name,
          email,
          message: description,
          cf_turnstile_response: token,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Falha no envio.');
      }

      setSuccess(true);
      setName('');
      setEmail('');
      setDescription('');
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
    <form class="feature-form" onSubmit={handleSubmit} noValidate>
      <div class="form-group">
        <label for="feature-name">Nome</label>
        <input
          id="feature-name"
          type="text"
          value={name}
          onChange={(e) => setName((e.target as HTMLInputElement).value)}
          required
          placeholder="Seu nome"
        />
      </div>

      <div class="form-group">
        <label for="feature-email">E-mail</label>
        <input
          id="feature-email"
          type="email"
          value={email}
          onChange={(e) => setEmail((e.target as HTMLInputElement).value)}
          required
          placeholder="seu@email.com"
        />
      </div>

      <div class="form-group">
        <label for="feature-description">Descrição da funcionalidade</label>
        <textarea
          id="feature-description"
          value={description}
          onChange={(e) =>
            setDescription((e.target as HTMLTextAreaElement).value)
          }
          required
          rows={5}
          placeholder="Descreva a funcionalidade que você gostaria de ver..."
        />
      </div>

      {/* Turnstile widget */}
      <div
        class="cf-turnstile"
        data-sitekey={SITE_KEY}
        data-action="feature-request"
      />

      {error && <div class="form-error">{error}</div>}
      {success && (
        <div class="form-success">Sugestão enviada com sucesso!</div>
      )}

      <button class="form-submit" type="submit" disabled={loading}>
        {loading ? 'Enviando...' : 'Enviar sugestão'}
      </button>
    </form>
  );
}
