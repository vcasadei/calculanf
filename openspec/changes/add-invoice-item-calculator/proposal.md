# Proposal

## Why

Accountants and people who issue invoices need the detailed, item-by-item
calculation the official API does (NCM/NBS, cClassTrib, CST, reductions), but
the official calculator has no screen and needs a server. With the engine
already in the browser, CalculaNF can offer this screen at low cost, reaching a
professional audience that also matters for partnerships. Lowest priority in
the roadmap.

## What Changes

- An item calculator screen: operation data (date, location, document type)
  and one or more items, each with its NCM or NBS, cClassTrib and values.
- Search and suggestion of NCM, NBS and cClassTrib by code or by description,
  from the official tables, with the CST and reductions each implies.
- Result per item and totals, with the official memória de cálculo shown in
  plain language and in its original form.
- Export of the input and the result in the official API's JSON format, and
  import of an input in that format.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `invoice-item-calculator`: Item-by-item CBS/IBS/IS calculation of an invoice with official code search, results per item and JSON import/export in the official format.

### Modified Capabilities
<!-- None. -->

## Impact

- **Personal data:** none required; the screen does not ask for names or
  documents of issuer or customer.
- **Dependencies:** none new expected.
- **Out of scope:** XML generation and validation of electronic invoices.
