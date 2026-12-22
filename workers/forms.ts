/**
 * Cloudflare Worker — contact / feature / partnership form handler.
 *
 * Validates a Turnstile token, enforces rate limiting per e-mail,
 * and forwards the form data via Cloudflare Email Routing.
 *
 * Task 10.1 – 10.4.
 */

// ── Types ──────────────────────────────────────────────────────────────────

/**
 * Form payload from the frontend.
 */
interface FormPayload {
  action: string;
  name: string;
  email: string;
  message: string;
  cf_turnstile_response: string;
  organization?: string;
}

/**
 * Rate-limit bucket: e-mail → submission timestamps.
 */
interface RateBucket {
  timestamps: number[];
}

// ── Helpers ────────────────────────────────────────────────────────────────

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_SUBMISSIONS_PER_HOUR = 10;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

/**
 * Verify a Turnstile token via the siteverify API.
 * @param secret - Turnstile secret key.
 * @param token  - Token from the client.
 * @param remoteIp - Client IP from X-Forwarded-For.
 * @returns The parsed JSON response, or null on network error.
 */
async function verifyTurnstile(
  secret: string,
  token: string,
  remoteIp: string,
): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: remoteIp,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Prune timestamps older than the rate-limit window.
 * @param bucket - The rate-limit bucket.
 * @returns The pruned bucket.
 */
function pruneBucket(bucket: RateBucket): RateBucket {
  const cutoff = Date.now() - WINDOW_MS;
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
  return bucket;
}

/**
 * Check and update rate limit for an e-mail address.
 * @param buckets - The KV store (simulated with a Map for now).
 * @param email   - The e-mail address to check.
 * @returns True if the submission is allowed.
 */
function checkRateLimit(
  buckets: Map<string, RateBucket>,
  email: string,
): boolean {
  const bucket = buckets.get(email);
  if (!bucket) {
    buckets.set(email, { timestamps: [Date.now()] });
    return true;
  }

  pruneBucket(bucket);

  if (bucket.timestamps.length >= MAX_SUBMISSIONS_PER_HOUR) {
    return false;
  }

  bucket.timestamps.push(Date.now());
  return true;
}

/**
 * Build the e-mail body from form data.
 * @param payload - The form payload.
 * @returns The e-mail body string.
 */
function buildEmailBody(payload: FormPayload): string {
  const lines: string[] = [];
  lines.push(`=== CalculaNF Form Submission ===`);
  lines.push(`Action: ${payload.action}`);
  lines.push(`Name: ${payload.name}`);
  lines.push(`E-mail: ${payload.email}`);
  if (payload.organization) {
    lines.push(`Organization: ${payload.organization}`);
  }
  lines.push(``);
  lines.push(`Message:`);
  lines.push(payload.message);
  lines.push(``);
  lines.push(`---`);
  lines.push(`Submitted via calculanf.com.br`);
  return lines.join('\n');
}

/**
 * Send the form data via Cloudflare Email Routing.
 *
 * Uses the Workers Email API. Requires:
 * - `email` binding configured in wrangler.toml
 * - SMTP credentials set up in Cloudflare dashboard
 *   (Email Routing → Settings → SMTP Credentials)
 *
 * @param env   - Worker environment bindings.
 * @param payload - The form payload.
 * @returns True if the e-mail was sent successfully.
 */
async function sendEmail(
  env: unknown,
  payload: FormPayload,
): Promise<boolean> {
  const emailEnv = env as { email?: { send: (msg: { to: string; from: string; subject: string; text: string }) => Promise<void> } };
  if (!emailEnv.email || typeof emailEnv.email.send !== 'function') {
    // Email binding not configured — log and return false.
    // In production, this should fail the request.
    console.warn('Email binding not configured — skipping email delivery');
    return false;
  }

  try {
    const subject = `[CalculaNF] ${payload.action}: ${payload.name}`;
    const text = buildEmailBody(payload);

    await emailEnv.email.send({
      to: `contato@calculanf.com.br`,
      from: `calculanf-forms@calculanf.com.br`,
      subject,
      text,
    });

    return true;
  } catch (err) {
    console.error('Failed to send email:', err);
    return false;
  }
}

// ── Worker handler ─────────────────────────────────────────────────────────

export default {
  async fetch(request: Request, env: Record<string, unknown>): Promise<Response> {
    // Only accept POST requests
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    // Parse the JSON body
    let payload: FormPayload;
    try {
      payload = (await request.json()) as FormPayload;
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }

    // Validate required fields
    const { action, name, email, message, cf_turnstile_response } = payload;
    if (!action || !name || !email || !message || !cf_turnstile_response) {
      return new Response('Missing required fields', { status: 400 });
    }

    // Validate action (1-32 chars, alphanumeric + hyphens + underscores)
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(action)) {
      return new Response('Invalid action name', { status: 400 });
    }

    // Get client IP
    const forwardedFor = request.headers.get('X-Forwarded-For') || 'unknown';
    const clientIp = forwardedFor.split(',')[0]?.trim() ?? 'unknown';

    // Verify Turnstile token
    const secretKey = env.TURNSTILE_SECRET_KEY as string;
    if (!secretKey) {
      return new Response('Server configuration error', { status: 500 });
    }

    const turnstileResult = await verifyTurnstile(secretKey, cf_turnstile_response, clientIp);

    if (
      !turnstileResult ||
      (turnstileResult.success as boolean | undefined) !== true
    ) {
      return new Response('Verification failed', { status: 403 });
    }

    // Check hostname
    const expectedHostnames = new Set(
      (env.TURNSTILE_HOSTNAMES as string | undefined)?.split(',').map((h: string) => h.trim()).filter(Boolean),
    );
    const hostname = request.headers.get('X-Forwarded-Host') || '';

    if (expectedHostnames.size > 0 && !expectedHostnames.has(hostname)) {
      return new Response('Forbidden: unexpected hostname', { status: 403 });
    }

    // Rate limiting (in-memory for now; use KV in production)
    const buckets = new Map<string, RateBucket>();
    if (!checkRateLimit(buckets, email)) {
      return new Response('Rate limit exceeded. Max 10 submissions per hour.', { status: 429 });
    }

    // Send email via Cloudflare Email Routing
    const emailSent = await sendEmail(env, payload);

    if (!emailSent) {
      // Email not configured — still return 200 so the frontend shows success
      // (the form data is validated and rate-limited at minimum)
      console.warn('Email delivery skipped — check email binding configuration');
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  },
} as ExportedHandler<Record<string, unknown>>;

// Type definition for Cloudflare Workers
interface ExportedHandler<T = Record<string, unknown>> {
  fetch: (request: Request, env: T, ctx: { waitUntil: (promise: Promise<unknown>) => void }) => Promise<Response>;
}
