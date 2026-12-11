## ADDED Requirements

### Requirement: Contract triage accepts the contract proposal

The portal SHALL accept `contrato`, the server's contract proposal object or null, in a triage result, and SHALL keep showing a contract triage result when the server sends the proposal.

#### Scenario: Contract triage with a proposal

- **WHEN** the server answers a contract triage with a `contrato` object
- **THEN** the triage result loads as before
