# Spec Delta

## Purpose

Helps visitors who do not remember their company's details by optionally filling the simulator from the public CNPJ data, while keeping the CNPJ private and the simulator usable when the lookup fails.

## ADDED Requirements

### Requirement: Opt-in lookup
The simulator SHALL offer a "Preencher com meu CNPJ" action that queries the public CNPJ data only when the visitor clicks it, after a notice that the CNPJ will be checked in an external public service. No lookup MUST happen on typing, on page load or when opening a share link.

#### Scenario: Visitor uses the lookup
- **AS A** visitor who does not remember their company type
- **WHEN** they type their CNPJ and choose "Preencher com meu CNPJ"
- **THEN** the site queries the public data once and shows what it found

#### Scenario: Shared link with CNPJ
- **AS A** person opening a share link that contains a CNPJ
- **WHEN** the simulator opens
- **THEN** no CNPJ lookup is made

### Requirement: Validate before querying
The site MUST validate the CNPJ's format and check digits before any query, and an invalid CNPJ MUST be reported next to the field without querying.

#### Scenario: Wrong check digit
- **AS A** visitor
- **WHEN** they type a CNPJ with a wrong check digit and click the action
- **THEN** the field shows "CNPJ inválido, confira os números" and no request is made

### Requirement: Confirm before filling
The site SHALL show the fields it can fill — MEI or Simples Nacional status and dates, main and secondary activities (CNAE) with the Simples annex they map to, legal nature, size, municipality and state, and declared taxation regime of previous years when present — and MUST fill them only after the visitor confirms; every filled field MUST stay editable.

#### Scenario: Confirmation
- **AS A** visitor
- **WHEN** the lookup returns that the company is in the Simples Nacional with a software CNAE
- **THEN** the site shows these facts and the annex they imply, and fills the simulator only after "Confirmar"

### Requirement: Personal data discarded
Partners' names, address, phone, e-mail and any other personal data returned by the lookup MUST be discarded immediately, never displayed, stored, logged or measured; the CNPJ itself MUST NOT be stored anywhere except the visitor's own saved simulations and share links.

#### Scenario: Partner names returned
- **AS A** privacy test
- **WHEN** the lookup returns the partners list
- **THEN** no partner name appears on the page, in storage, in logs or in analytics

### Requirement: Lookup failures never block the simulator
When the lookup service is unavailable, slow, rate-limited, returns "not found", or returns data in an unexpected format, or the device is offline, the site MUST show a plain message for that case, keep everything already filled and let the visitor continue manually.

#### Scenario: Service down
- **AS A** visitor
- **WHEN** the lookup service answers with a server error
- **THEN** the site says "Não conseguimos consultar o CNPJ agora. Preencha manualmente ou tente de novo mais tarde" and the fields stay editable

#### Scenario: Timeout
- **AS A** visitor on a slow connection
- **WHEN** the lookup takes longer than the time limit
- **THEN** the request is cancelled and the same message is shown

#### Scenario: Rate limited
- **AS A** visitor
- **WHEN** the lookup service answers that too many requests were made
- **THEN** the site asks them to try again in a few minutes

#### Scenario: CNPJ not found
- **AS A** visitor
- **WHEN** the lookup service answers that the CNPJ does not exist
- **THEN** the site says it found no company with that CNPJ and asks them to check the number

#### Scenario: Unexpected response
- **AS A** visitor
- **WHEN** the lookup returns data in a format the site does not recognize
- **THEN** the site fills nothing and shows the "fill manually" message

#### Scenario: Offline
- **AS A** visitor without connectivity
- **WHEN** they choose the action
- **THEN** the site says they appear to be offline and the simulator stays usable

### Requirement: Lookup contract monitored
A scheduled check SHALL query the lookup service with the CNPJ of a public company and MUST fail and notify the owner when the response format no longer matches what the site expects.

#### Scenario: Format changed
- **AS A** the scheduled check
- **WHEN** the lookup service renames a field the site uses
- **THEN** the check fails and the owner is notified by GitHub
