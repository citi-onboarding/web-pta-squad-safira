## ADDED Requirements

### Requirement: Contract list accepts who handled a notice

The portal SHALL accept `avisoTratadoPorNome`, a name or null, in each contract the server lists, and SHALL keep loading the contract list and the dashboard notices when the server sends it.

#### Scenario: Server reports who handled a notice

- **WHEN** the server lists a contract with `avisoTratadoEm` and `avisoTratadoPorNome` filled
- **THEN** the contract list loads as before
