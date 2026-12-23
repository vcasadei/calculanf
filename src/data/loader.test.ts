import { describe, expect, it, vi } from 'vitest';
import { carregarDados, FalhaDownloadDadosError, BancoCorrompidoError, PREFIXO_CACHE, type AmbienteCarregamento, type FontesDados } from './loader.ts';

/** In-memory Cache Storage with the methods the loader uses. */
class CachesFalsos {
  readonly lojas = new Map<string, Map<string, Uint8Array>>();
  open(nome: string): Promise<Cache> {
    let loja = this.lojas.get(nome);
    if (loja === undefined) {
      loja = new Map();
      this.lojas.set(nome, loja);
    }
    const l = loja;
    const cache = {
      match: (url: string) => Promise.resolve(l.has(url) ? new Response(l.get(url)?.slice()) : undefined),
      put: async (url: string, resposta: Response) => {
        l.set(url, new Uint8Array(await resposta.arrayBuffer()));
      },
      delete: (url: string) => Promise.resolve(l.delete(url)),
    };
    return Promise.resolve(cache as unknown as Cache);
  }
  keys(): Promise<string[]> {
    return Promise.resolve([...this.lojas.keys()]);
  }
  delete(nome: string): Promise<boolean> {
    return Promise.resolve(this.lojas.delete(nome));
  }
}

const ARQUIVOS: Record<string, Uint8Array> = {
  '/dados/v1/calculadora.db': new Uint8Array([1, 2, 3]),
  '/dados/v2/calculadora.db': new Uint8Array([4, 5, 6]),
  '/dados/sql-wasm.wasm': new Uint8Array([0, 97, 115, 109]),
};

function fontes(versao: string): FontesDados {
  return { versao, urlBanco: `/dados/${versao}/calculadora.db`, urlRuntime: '/dados/sql-wasm.wasm' };
}

function servidor() {
  return vi.fn((entrada: string | URL | Request) => {
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    const corpo = ARQUIVOS[url];
    return Promise.resolve(corpo === undefined ? new Response('não achei', { status: 404 }) : new Response(corpo.slice()));
  });
}

function ambiente(fetch: AmbienteCarregamento['fetch'], caches: CachesFalsos | undefined = new CachesFalsos()): AmbienteCarregamento {
  return { fetch, caches: caches as unknown as CacheStorage | undefined };
}

describe('carregarDados', () => {
  it('downloads the database and the runtime on the first visit', async () => {
    const fetch = servidor();
    const dados = await carregarDados(fontes('v1'), ambiente(fetch));
    expect(dados).toEqual({ versao: 'v1', banco: new Uint8Array([1, 2, 3]), runtime: new Uint8Array([0, 97, 115, 109]), doCache: false });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('Repeat visit: with an unchanged version, the second load makes no network request', async () => {
    const fetch = servidor();
    const caches = new CachesFalsos();
    await carregarDados(fontes('v1'), ambiente(fetch, caches));
    fetch.mockClear();
    const dados = await carregarDados(fontes('v1'), ambiente(fetch, caches));
    expect(fetch).not.toHaveBeenCalled();
    expect(dados.doCache).toBe(true);
    expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('downloads a new version and drops the cache of the older one', async () => {
    const fetch = servidor();
    const caches = new CachesFalsos();
    caches.lojas.set('outro-site', new Map());
    await carregarDados(fontes('v1'), ambiente(fetch, caches));
    const dados = await carregarDados(fontes('v2'), ambiente(fetch, caches));
    expect(dados.banco).toEqual(new Uint8Array([4, 5, 6]));
    expect(dados.doCache).toBe(false);
    expect([...caches.lojas.keys()].sort()).toEqual([`${PREFIXO_CACHE}v2`, 'outro-site']);
  });

  describe('Download fails', () => {
    it('returns an error the caller can show with a retry action, and a retry after recovery succeeds', async () => {
      const caches = new CachesFalsos();
      const offline = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
      const erro = await carregarDados(fontes('v1'), ambiente(offline, caches)).catch((e: unknown) => e);
      expect(erro).toBeInstanceOf(FalhaDownloadDadosError);
      expect(erro).toMatchObject({
        podeTentarNovamente: true,
        message: 'Não foi possível baixar os dados oficiais da calculadora. Verifique sua conexão e tente de novo.',
        cause: 'Failed to fetch',
      });

      const dados = await carregarDados(fontes('v1'), ambiente(servidor(), caches));
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('treats an HTTP error as a failed download and caches nothing', async () => {
      const caches = new CachesFalsos();
      const erro = await carregarDados(fontes('v9'), ambiente(servidor(), caches)).catch((e: unknown) => e);
      expect(erro).toMatchObject({ name: 'FalhaDownloadDadosError', url: '/dados/v9/calculadora.db', cause: 'HTTP 404' });
      expect(caches.lojas.get(`${PREFIXO_CACHE}v9`)?.has('/dados/v9/calculadora.db')).toBe(false);
    });

    it('treats a body interrupted mid-download as a failed download', async () => {
      const quebrado = vi.fn(() =>
        Promise.resolve({ ok: true, status: 200, arrayBuffer: () => Promise.reject(new Error('connection reset')) } as unknown as Response),
      );
      await expect(carregarDados(fontes('v1'), ambiente(quebrado))).rejects.toMatchObject({ cause: 'connection reset' });
    });

    it('describes a body interrupted with a non-Error reason', async () => {
      const quebrado = vi.fn(() =>
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- some runtimes reject with a string
        Promise.resolve({ ok: true, status: 200, arrayBuffer: () => Promise.reject('aborted') } as unknown as Response),
      );
      await expect(carregarDados(fontes('v1'), ambiente(quebrado))).rejects.toMatchObject({ cause: 'aborted' });
    });

    it('describes a non-Error rejection', async () => {
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- a fetch polyfill may reject with a string
      const estranho = vi.fn(() => Promise.reject('offline'));
      await expect(carregarDados(fontes('v1'), ambiente(estranho))).rejects.toMatchObject({ cause: 'offline' });
    });
  });

  describe('without a usable cache', () => {
    it('downloads every time when Cache Storage does not exist', async () => {
      const fetch = servidor();
      await carregarDados(fontes('v1'), ambiente(fetch, undefined));
      await carregarDados(fontes('v1'), { fetch });
      expect(fetch).toHaveBeenCalledTimes(4);
    });

    it('works when opening, writing or listing the cache fails', async () => {
      const fetch = servidor();
      const bloqueado = { open: () => Promise.reject(new Error('SecurityError')), keys: () => Promise.reject(new Error('x')) };
      expect((await carregarDados(fontes('v1'), { fetch, caches: bloqueado as unknown as CacheStorage })).banco).toEqual(
        new Uint8Array([1, 2, 3]),
      );
      const cheio = {
        open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.reject(new Error('QuotaExceededError')) }),
        keys: () => Promise.resolve([]),
      };
      expect((await carregarDados(fontes('v1'), { fetch, caches: cheio as unknown as CacheStorage })).doCache).toBe(false);
    });

    it('uses the global fetch and caches by default', async () => {
      const fetch = servidor();
      vi.stubGlobal('fetch', fetch);
      vi.stubGlobal('caches', new CachesFalsos());
      try {
        expect((await carregarDados(fontes('v1'))).banco).toEqual(new Uint8Array([1, 2, 3]));
        expect((await carregarDados(fontes('v1'))).doCache).toBe(true);
        expect(fetch).toHaveBeenCalledTimes(2);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe('checksum of the database', () => {
    /** SHA-256 of the bytes [1, 2, 3], computed elsewhere (sha256sum). */
    const SHA_123 = '039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81';

    it('hash right with the real SHA-256 of the browser: loads normally', async () => {
      const fetch = servidor();
      const caches = new CachesFalsos();
      const dados = await carregarDados({ ...fontes('v1'), sha256Banco: SHA_123 }, ambiente(fetch, caches));
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('the real SHA-256 hashes only the bytes of the view, not its whole buffer', async () => {
      const grande = new Uint8Array([9, 1, 2, 3, 9]);
      const fetch = vi.fn((entrada: string | URL | Request) => {
        const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
        return Promise.resolve(new Response(url.includes('calculadora.db') ? grande.subarray(1, 4).slice() : new Uint8Array([0, 97, 115, 109])));
      });
      const dados = await carregarDados({ ...fontes('v1'), sha256Banco: SHA_123 }, { fetch });
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('hash wrong in cache, right on network: returns network bytes and doCache: false', async () => {
      const fetch = servidor();
      const caches = new CachesFalsos();
      // Put wrong bytes in cache
      caches.lojas.get(`${PREFIXO_CACHE}v1`)?.set('/dados/v1/calculadora.db', new Uint8Array([99, 99, 99]));
      fetch.mockClear();
      const sha256Injetado = (b: Uint8Array) => {
        if (b[0] === 99) return Promise.resolve('wrong');
        return Promise.resolve(String(b.length));
      };
      const dados = await carregarDados({ ...fontes('v1'), sha256Banco: '3' }, { fetch, caches: caches as unknown as CacheStorage, sha256: sha256Injetado });
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
      expect(dados.doCache).toBe(false);
      // 2 calls: first cache hit for banco (wrong hash), then fresh download for banco + runtime
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('hash wrong twice: throws BancoCorrompidoError, database not cached', async () => {
      const caches = new CachesFalsos();
      // Put wrong bytes in cache
      caches.lojas.get(`${PREFIXO_CACHE}v1`)?.set('/dados/v1/calculadora.db', new Uint8Array([99, 99, 99]));
      // Network also returns wrong bytes on the retry
      const fetchErrado = vi.fn((entrada: string | URL | Request) => {
        const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
        if (url.includes('calculadora.db')) return Promise.resolve(new Response(new Uint8Array([88, 88, 88]).slice()));
        return Promise.resolve(new Response(new Uint8Array([0, 97, 115, 109]).slice()));
      });
      const sha256Injetado = (b: Uint8Array) => {
        if (b[0] === 99 || b[0] === 88) return Promise.resolve('wrong');
        return Promise.resolve(String(b.length));
      };
      const erro = await carregarDados({ ...fontes('v1'), sha256Banco: '3' }, { fetch: fetchErrado, caches: caches as unknown as CacheStorage, sha256: sha256Injetado }).catch((e: unknown) => e);
      expect(erro).toBeInstanceOf(BancoCorrompidoError);
      expect(erro).toMatchObject({
        podeTentarNovamente: true,
        message: 'Os dados oficiais baixados estão corrompidos. Tente de novo em alguns minutos.',
      });
      // Cache should not have the database
      expect(caches.lojas.get(`${PREFIXO_CACHE}v1`)?.has('/dados/v1/calculadora.db')).toBe(false);
    });

    it('no sha256Banco: does not check (old behavior)', async () => {
      const fetch = servidor();
      const caches = new CachesFalsos();
      const fontesSemHash = fontes('v1');
      // sha256Banco is undefined by default
      const dados = await carregarDados(fontesSemHash, ambiente(fetch, caches));
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('uppercase expected hash: accepts', async () => {
      const fetch = servidor();
      const caches = new CachesFalsos();
      const dados = await carregarDados({ ...fontes('v1'), sha256Banco: SHA_123.toUpperCase() }, ambiente(fetch, caches));
      expect(dados.banco).toEqual(new Uint8Array([1, 2, 3]));
    });
  });
});
