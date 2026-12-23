# Tasks

## 1. Official code lists (#127)

- [x] 1.1 `src/data/lookups/codigos.ts`: NCM, NBS, classifications, situations and legal bases valid on a date, with the open-data endpoints' filters; docblocks
- [x] 1.2 New `dados-abertos` fixtures for the dates the screen uses; parity test of the lists against `data/references/dados-abertos/` (skipped without the files, like the other parity tests)
- [x] 1.3 `src/itens/busca-codigos.ts`: match by code prefix or all words of the description (no accents, no case), cap of 30, applicable classifications first; tests covering scenarios: Search by description, Nothing found
- [x] 1.4 `docs/calculadora-itens.md`: where each list comes from and how the search matches

## 2. Operation state, errors and reading (#128)

- [x] 2.1 `src/itens/estado.ts`: the request-shaped state; add, edit, duplicate and remove items; tests
- [x] 2.2 `src/itens/erros.ts`: place each official violation next to its item or field, the rest in a banner; test covering scenario: Item with an error
- [x] 2.3 `src/itens/leitura.ts`: plain reading from the ROC's numbers only (base × rate = value, reductions, deferral); test that every number in the reading appears in the ROC; test covering scenario: Reading the memória
- [x] 2.4 Update `docs/calculadora-itens.md` (state, errors, reading)

## 3. Import, export and link (#129)

- [x] 3.1 `src/itens/arquivo.ts`: export request and response; import through `lerOperacao`/`validarOperacao`; tests covering scenarios: Export and re-import, Invalid file
- [x] 3.2 Share link in the fragment with a size limit; test that the link restores the operation
- [x] 3.3 Update `docs/calculadora-itens.md` (files and link)

## 4. Screen (#130)

- [x] 4.1 Worker message `calcularItens` (one engine call per operation) and `buscarCodigos`; test that the worker's answer equals `calcularRegimeGeral` for a parity fixture
- [x] 4.2 `src/components/itens/CalculadoraItens.tsx` in the brand style: operation, item cards, "Campos avançados", code search, cClassTrib details (CST, reduction, legal basis), results per item and totals, memória original/plain switch
- [x] 4.3 `/calculadora-itens` replaces the "em breve" page; menu and home tile point to it; analytics event `itens` in `src/lib/medicao.ts` and `docs/medicao.md`
- [x] 4.4 e2e (desktop and phone): scenario Two items (values equal to the engine's response), Item with an error, Search by description, Export and re-import, Invalid file; axe in both themes; A4 print
- [x] 4.5 Owner checks the page on a phone and a desktop, in both themes (verified by the owner on 23/12/2026)

## 5. Quality Gates (#131)

- [x] 5.1 `npm run build`
- [x] 5.2 `npm run lint`
- [x] 5.3 `npm run typecheck`
- [x] 5.4 `npm run test:coverage` (90% lines and branches in `src/engine` and `src/data` kept)
- [x] 5.5 CI green on the PR, including `parity` and `e2e`
