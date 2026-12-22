# Spec Delta

## Purpose

Estimates how much a visitor pays today in PIS, COFINS, ICMS, ISS and IPI, so the site can compare the current system with the new one using clearly sourced, editable assumptions.

## ADDED Requirements

### Requirement: Estimate current consumption taxes
The site SHALL estimate PIS, COFINS, ICMS, ISS and IPI for a given amount (one sale or a monthly revenue), activity type (goods, services or both), state, regime (Simples Nacional, Lucro Presumido, Lucro Real) and, for goods, whether IPI applies, returning each tax's amount and rate.

#### Scenario: Services in Lucro Presumido
- **AS A** visitor with services under Lucro Presumido in São Paulo
- **WHEN** they ask for today's estimate on R$ 10.000,00 of monthly revenue
- **THEN** the site shows PIS and COFINS at the cumulative rates and ISS at the default municipal rate, each with its amount

#### Scenario: Simples Nacional
- **AS A** visitor in the Simples Nacional
- **WHEN** they ask for today's estimate
- **THEN** the consumption taxes are shown as the share of the DAS that corresponds to them, calculated by the Simples Nacional rules

### Requirement: PIS and COFINS follow the regime
The estimate SHALL use the PIS and COFINS system that the law sets for the regime: cumulative at 0.65% and 3% in Lucro Presumido (Lei 9.718/1998), non-cumulative at 1.65% and 7.6% with credits in Lucro Real (Lei 10.637/2002 and Lei 10.833/2003), and the share of the DAS in the Simples Nacional.

#### Scenario: Lucro Real with purchases
- **AS A** visitor in Lucro Real
- **WHEN** they ask for today's estimate with purchases that give credit
- **THEN** PIS and COFINS are shown at 9.25% on revenue minus the credits on those purchases, each step shown

### Requirement: ICMS and ISS defaults
The ICMS rate SHALL default to the general internal rate of the state the visitor picks, transcribed from that state's law with its source and validity dates; the ISS rate SHALL be asked from the visitor, and when they answer "Não sei" the estimate SHALL use 5%, the maximum set by LC 116/2003, marked as an assumption.

#### Scenario: Visitor does not know the ISS rate
- **AS A** visitor who provides services and does not know their municipality's ISS rate
- **WHEN** they answer "Não sei"
- **THEN** the estimate uses 5% and says it is the legal maximum, used as an assumption

#### Scenario: ICMS from the state
- **AS A** visitor selling goods in Minas Gerais
- **WHEN** they pick the state
- **THEN** the estimate uses Minas Gerais's general internal ICMS rate with a link to the state law

### Requirement: Every assumption sourced and editable
Every rate used in the estimate MUST show its source (law, state or municipal publication, or "average used by CalculaNF" with how it was obtained) and MUST be editable by the visitor; an edited rate MUST be marked as the visitor's assumption in the result and in shares.

#### Scenario: Visitor knows their ISS rate
- **AS A** visitor whose municipality charges 2% ISS on their service
- **WHEN** they change the ISS rate from the default to 2%
- **THEN** the estimate is recalculated and the ISS rate is shown as their assumption

#### Scenario: Rate outside the legal range
- **AS A** visitor
- **WHEN** they type an ISS rate below 2% or above 5%
- **THEN** the field warns that the law sets ISS between 2% and 5% and still lets them keep the value, marked as unusual

### Requirement: Estimate stated as an estimate
The legacy estimate MUST be labeled as an approximation everywhere it appears, and MUST list what it does not consider (such as ICMS tax substitution, state tax benefits and specific municipal regimes).

#### Scenario: Limitations shown
- **AS A** visitor
- **WHEN** they read today's estimate
- **THEN** they see that it is an approximation and the list of what it does not consider
