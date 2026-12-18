# Spec Delta

## Purpose

Gives accountants and invoice issuers the official item-by-item CBS, IBS and IS calculation in the browser, with code search over the official tables and import and export in the official API's format.

## ADDED Requirements

### Requirement: Operation with several items
The screen SHALL let the visitor enter the operation's date, location and document type and add, edit, duplicate and remove items, each with NCM or NBS, cClassTrib, quantity and values, and calculate them with the official engine.

#### Scenario: Two items
- **AS A** accountant
- **WHEN** they enter an operation with two items and calculate
- **THEN** they see each item's CBS, IBS UF, IBS Mun and IS and the operation totals, equal to the official engine's response

#### Scenario: Item with an error
- **AS A** accountant
- **WHEN** one item has a cClassTrib not valid on the operation date
- **THEN** the screen shows the official error next to that item and keeps all inputs

### Requirement: Code search
The screen SHALL let the visitor find NCM, NBS and cClassTrib by code prefix or by words of the description, showing only codes valid on the operation date, and for a chosen cClassTrib MUST show its CST, the reduction it applies and its legal basis.

#### Scenario: Search by description
- **AS A** visitor
- **WHEN** they type "consultoria" in the NBS search
- **THEN** they see matching NBS codes with descriptions, valid on the operation date

#### Scenario: Nothing found
- **AS A** visitor
- **WHEN** a search matches no code
- **THEN** the screen says nothing was found and suggests searching by fewer words

### Requirement: Memória de cálculo
Each item's result SHALL show the official memória de cálculo in its original form and a plain-language reading of it.

#### Scenario: Reading the memória
- **AS A** visitor
- **WHEN** they open an item's memória de cálculo
- **THEN** they can switch between the original text and the plain-language reading

### Requirement: Import and export in the official format
The screen SHALL export the input and the result as JSON in the official API's request and response formats, and MUST import an input JSON in the official request format, rejecting an invalid file with a message that names the problem.

#### Scenario: Export and re-import
- **AS A** accountant
- **WHEN** they export the input and import it later
- **THEN** the screen shows the same operation and items

#### Scenario: Invalid file
- **AS A** visitor
- **WHEN** they import a file that is not a valid request
- **THEN** the screen shows which field is wrong and keeps the current inputs
