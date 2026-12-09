## MODIFIED Requirements

### Requirement: Document triage from the profile

The profile SHALL offer "Subir documento na triagem" to VENDEDOR and GERENTE, leading to the "Triagem de documentos" page for that client (prototype 3.3), whose upload sends that client with the document. FINANCEIRO MUST NOT see the action, because the triage is not in the finance menu.

#### Scenario: Salesperson goes to the triage

- **WHEN** the salesperson chooses "Subir documento na triagem" on a profile
- **THEN** the portal opens the "Triagem de documentos" page for that client

#### Scenario: Finance does not see the triage action

- **WHEN** a finance user opens a profile
- **THEN** the profile shows no "Subir documento na triagem" action
