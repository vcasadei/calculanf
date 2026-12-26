/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Short commit of the build, for error reports (astro.config). */
  readonly PUBLIC_VERSAO?: string;
  /** `sim` only in the test build with ads (`scripts/build-anuncios.ts`). */
  readonly PUBLIC_ANUNCIOS_TESTE?: string;
}
