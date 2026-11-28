## Purpose

Tells every signed-in user when the portal data was last synchronized with the ERP, and whether the ERP is failing, so nobody trusts old data without knowing it (US-002).

## ADDED Requirements

### Requirement: ERP sync indicator in the header

Every signed-in page SHALL show, in the header, the end time of the last successful synchronization returned by `GET /sync/status`. When the latest result is not a failure it SHALL read "Sincronizado com o ERP em dd/mm/aaaa hh:mm"; when the latest result is a failure it SHALL read "ERP fora do ar · dados de dd/mm/aaaa hh:mm". The indicator SHALL always use text, not color alone. When no synchronization has succeeded yet, or the status cannot be read, the indicator MUST NOT be shown and the page MUST keep working.

#### Scenario: Last synchronization succeeded

- **WHEN** the API returns a last successful synchronization at 27/11/2026 10:03 in Recife and the result SUCESSO
- **THEN** the header shows "Sincronizado com o ERP em 27/11/2026 10:03"

#### Scenario: Latest synchronization failed

- **WHEN** the API returns a last successful synchronization at 27/11/2026 10:03 and the result FALHA
- **THEN** the header shows "ERP fora do ar · dados de 27/11/2026 10:03"

#### Scenario: Nothing synchronized yet

- **WHEN** the API returns no successful synchronization
- **THEN** the header shows no sync indicator and the page works normally

#### Scenario: Status unavailable

- **WHEN** the status request fails
- **THEN** the header shows no sync indicator and the page works normally
