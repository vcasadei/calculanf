/**
 * "Preencher com meu CNPJ" (spec `cnpj-prefill`): optional, closed by default. The lookup runs
 * only on the visitor's click; the facts are shown first and fill the answers only after
 * "Usar estes dados". Nothing personal is shown, because the parser never keeps it.
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Respostas } from '../../lib/simulador.ts';
import { registrar } from '../../lib/medicao.ts';
import { cnpjValido, consultarCnpj, MENSAGENS_CNPJ, respostasDoCnpj, type DadosCnpj } from '../../pme/cnpj.ts';

const sim = (v: boolean | null): string => (v === null ? 'não informado' : v ? 'sim' : 'não');

/**
 * The CNPJ box.
 * @param props - `preencher` merges the answers the visitor accepted.
 * @returns The collapsible box.
 */
export default function Cnpj({ preencher }: { preencher: (r: Respostas) => void }): JSX.Element {
  const [cnpj, setCnpj] = useState('');
  const [estado, setEstado] = useState<{ tipo: 'livre' } | { tipo: 'consultando' } | { tipo: 'erro'; mensagem: string } | { tipo: 'ok'; dados: DadosCnpj } | { tipo: 'usado' }>({ tipo: 'livre' });

  const consultar = async (): Promise<void> => {
    if (!cnpjValido(cnpj)) { setEstado({ tipo: 'erro', mensagem: MENSAGENS_CNPJ.invalido }); return; }
    setEstado({ tipo: 'consultando' });
    const r = await consultarCnpj(cnpj, { fetch: (url, init) => fetch(url, init), online: () => navigator.onLine });
    setEstado(r.tipo === 'ok' ? { tipo: 'ok', dados: r.dados } : { tipo: 'erro', mensagem: MENSAGENS_CNPJ[r.tipo] });
  };

  return (
    <details class="cnpj">
      <summary>Preencher com meu CNPJ (opcional)</summary>
      <p class="cnpj__aviso">Só quando você clicar em "Consultar", o CNPJ vai para a BrasilAPI, um serviço público e gratuito, que devolve os dados públicos da Receita. Usamos só os dados da empresa: nomes de sócios, endereço e contatos são descartados. <a href="/privacidade">Privacidade</a></p>
      <form class="cnpj__linha" onSubmit={(e) => { e.preventDefault(); void consultar(); }}>
        <label for="cnpj">CNPJ</label>
        <input id="cnpj" name="cnpj" inputMode="text" autoComplete="off" maxLength={18} value={cnpj} onInput={(e) => { setCnpj(e.currentTarget.value); }} />
        <button type="submit" class="botao-sec" disabled={estado.tipo === 'consultando'}>{estado.tipo === 'consultando' ? 'Consultando…' : 'Consultar'}</button>
      </form>
      {estado.tipo === 'erro' && <p class="cnpj__erro" role="alert">{estado.mensagem}</p>}
      {estado.tipo === 'usado' && <p role="status">Pronto: preenchemos o que o cadastro informa (estado, município e, quando dá, a sua opção atual). Confira as perguntas abaixo.</p>}
      {estado.tipo === 'ok' && (
        <div class="cnpj__dados" role="status">
          <dl>
            <dt>Optante do Simples</dt><dd>{sim(estado.dados.simples)}{estado.dados.dataOpcaoSimples !== null && ` (desde ${estado.dados.dataOpcaoSimples.split('-').reverse().join('/')})`}</dd>
            <dt>MEI</dt><dd>{sim(estado.dados.mei)}</dd>
            <dt>Atividade principal (CNAE)</dt><dd>{estado.dados.cnae.codigo} – {estado.dados.cnae.descricao}</dd>
            {estado.dados.cnaesSecundarios.length > 0 && <><dt>Outras atividades</dt><dd>{estado.dados.cnaesSecundarios.map((c) => `${String(c.codigo)} – ${c.descricao}`).join('; ')}</dd></>}
            <dt>Natureza jurídica</dt><dd>{estado.dados.naturezaJuridica}</dd>
            {estado.dados.porte !== null && <><dt>Porte</dt><dd>{estado.dados.porte}</dd></>}
            <dt>Município</dt><dd>{estado.dados.municipio} ({estado.dados.uf})</dd>
          </dl>
          <p>O anexo do Simples não vem do CNPJ: ele depende do tipo de receita, e o perfil que você escolher já o preenche.</p>
          <button type="button" class="botao" onClick={() => { preencher(respostasDoCnpj(estado.dados)); setEstado({ tipo: 'usado' }); registrar('cnpj', { usou: 'sim' }); }}>Usar estes dados</button>
        </div>
      )}
    </details>
  );
}
