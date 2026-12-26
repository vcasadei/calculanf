/**
 * What this build of the site uses for ads: off, on, or the test build with a fake publisher
 * (`scripts/build-anuncios.ts`). Apart from `anuncios.ts` because only Vite fills `import.meta.env`.
 */
import { promessas, type Promessas } from './textos-privacidade.ts';
import { SITE, type Posicao } from './anuncios.ts';

/** True on the live site when ads are on, and in the test build (`scripts/build-anuncios.ts`). */
export const ANUNCIOS_ATIVOS: boolean = SITE.ligados || import.meta.env.PUBLIC_ANUNCIOS_TESTE === 'sim';

/** The owner's AdSense publisher ID. Public: it is also in `public/ads.txt` and in every page. */
export const EDITOR_ADSENSE = 'ca-pub-6668472485599713';

/** The publisher and the ad unit of each position; the units are still missing (task 8.1). A fake publisher in tests. */
export const ADSENSE: Readonly<{ editor: string; blocos: Readonly<Record<Posicao, string>> }> = import.meta.env.PUBLIC_ANUNCIOS_TESTE === 'sim'
  ? { editor: 'ca-pub-0000000000000000', blocos: { topo: '1', meio: '2', fim: '3' } }
  : { editor: EDITOR_ADSENSE, blocos: { topo: '', meio: '', fim: '' } };

/** The short privacy promises of this build. */
export const PROMESSAS: Promessas = promessas(ANUNCIOS_ATIVOS);
