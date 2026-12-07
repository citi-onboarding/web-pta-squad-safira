## MODIFIED Requirements

### Requirement: Profile states

The profile SHALL announce that it is loading while it waits for the API, and on an API failure other than 404 SHALL show "Não foi possível carregar o cliente. Tente de novo." with "Tentar de novo". The card "Risco de deixar de comprar" SHALL show the client's latest churn risk from the profile: the band as "Risco alto", "Risco médio" or "Risco baixo" in words with an icon, the main reason under "Motivo principal", and "Calculado em DD/MM/AAAA HH:mm" in Recife time. For a high or medium band, the card SHALL show under "Contato" the same contact state as the page "Clientes em risco" (deadline, "Contato atrasado", recorded or earlier contact), read from `GET /clientes-em-risco` filtered by the client's segment, and SHALL offer "Marcar contato" to the GERENTE with the same confirmation. A client absent from that list shows no contact; a failed read shows "Não foi possível carregar o contato." with "Tentar de novo". When the profile has no risk, the card SHALL show "O risco de deixar de comprar aparece aqui quando estiver calculado.".

#### Scenario: Profile API failure

- **WHEN** the API answers the profile with a server error
- **THEN** the portal shows "Não foi possível carregar o cliente. Tente de novo." and "Tentar de novo"

#### Scenario: Churn risk not available yet

- **WHEN** the profile has no risk
- **THEN** the profile shows "O risco de deixar de comprar aparece aqui quando estiver calculado."

#### Scenario: High churn risk

- **WHEN** the profile has a high risk with "Está há 75 dias sem comprar." calculated at 07/12/2026 06:00 in Recife
- **THEN** the card shows "Risco alto", "Motivo principal" with "Está há 75 dias sem comprar.", "Calculado em 07/12/2026 06:00", and under "Contato" "Prazo: 14/12/2026"

#### Scenario: Low churn risk

- **WHEN** the profile has a low risk with "Compra no ritmo de sempre."
- **THEN** the card shows "Risco baixo" and "Compra no ritmo de sempre.", without "Contato", and the profile does not read the clients at risk
