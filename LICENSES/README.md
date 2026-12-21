# Avisos de licença

O CalculaNF usa dados, regras e bibliotecas de terceiros. Este é o aviso de licença de cada
um. Os arquivos acompanham a release de dados e serão mostrados na página de licenças do site.

| Arquivo | O que cobre | Licença |
| --- | --- | --- |
| [receita-federal-calculadora-rtc.txt](receita-federal-calculadora-rtc.txt) | Banco de dados, fixtures e regras de cálculo portadas do repositório [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) | MIT |
| [sql.js.txt](sql.js.txt) | sql.js 1.17.0, que roda o banco no navegador | MIT |
| [sqlite.txt](sqlite.txt) | SQLite, compilado dentro do sql.js | Domínio público |
| [bigdecimal.js.txt](bigdecimal.js.txt) | bigdecimal.js 1.7.2, aritmética decimal igual à do Java | GPL-2.0 com Classpath Exception |
| [astro.txt](astro.txt) | Astro 7.x, gerador de site estático | MIT |
| [preact.txt](preact.txt) | Preact 10.x, biblioteca UI para componentes interativos | MIT |
| [preact-render-to-string.txt](preact-render-to-string.txt) | preact-render-to-string, renderizador SSR do Preact | MIT |
| [@astrojs/preact.txt](\@astrojs/preact.txt) | @astrojs/preact, integração Preact para Astro | MIT |
| [@astrojs/sitemap.txt](\@astrojs/sitemap.txt) | @astrojs/sitemap, integração Astro para sitemap.xml | MIT |
| [@types/react.txt](\@types/react.txt) | @types/react, definições de tipo para Preact (compatível) | MIT |
| [@types/react-dom.txt](\@types/react-dom.txt) | @types/react-dom, definições de tipo para Preact DOM (compatível) | MIT |

O teste `scripts/lib/licenses.test.ts` falha se uma dependência de produção ficar sem aviso
aqui, ou se um aviso deixar de ser idêntico ao do pacote instalado.
