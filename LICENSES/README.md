# Avisos de licença

O CalculaNF usa dados, regras e bibliotecas de terceiros. Este é o aviso de licença de cada
um. Os arquivos acompanham a release de dados e serão mostrados na página de licenças do site.

| Arquivo | O que cobre | Licença |
| --- | --- | --- |
| [receita-federal-calculadora-rtc.txt](receita-federal-calculadora-rtc.txt) | Banco de dados, fixtures e regras de cálculo portadas do repositório [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) | MIT |
| [sql.js.txt](sql.js.txt) | sql.js 1.17.0, que roda o banco no navegador | MIT |
| [sqlite.txt](sqlite.txt) | SQLite, compilado dentro do sql.js | Domínio público |
| [bigdecimal.js.txt](bigdecimal.js.txt) | bigdecimal.js 1.7.2, aritmética decimal igual à do Java | GPL-2.0 com Classpath Exception |

O teste `scripts/lib/licenses.test.ts` falha se uma dependência de produção ficar sem aviso
aqui, ou se um aviso deixar de ser idêntico ao do pacote instalado.
