## MODIFIED Requirements

### Requirement: Profile states

The profile SHALL announce that it is loading while it waits for the API, and on an API failure other than 404 SHALL show "Não foi possível carregar o cliente. Tente de novo." with "Tentar de novo". The card "Risco de deixar de comprar" SHALL show the client's latest churn risk from the profile: the band as "Risco alto", "Risco médio" or "Risco baixo" in words with an icon, the main reason under "Motivo principal", and "Calculado em DD/MM/AAAA HH:mm" in Recife time. For a high or medium band, the card SHALL show under "Contato" the same contact state as the page "Clientes em risco" (deadline, "Contato atrasado", recorded or earlier contact), read from `GET /clientes-em-risco` without filters (the list the page "Clientes em risco" and the salesperson's block also keep in the cache, reused for one minute) and found by the client's id, so a client whose segment changed after the calculation is still found. It SHALL offer "Registrar contato" to the GERENTE and the VENDEDOR with the same dialog and answers as the page. A client absent from that list shows no contact; a failed read shows "Não foi possível carregar o contato." with "Tentar de novo"; an offline browser shows "Carregando o contato…". When recording answers 409 or 404, the card SHALL show the page's message, with the focus, even if the client is no longer in the list read again, and SHALL read the profile again so the risk shown is the new calculation; the message and its focus SHALL stay when the profile read again has a low band or no risk at all. When the profile has no risk, the card SHALL show "O risco de deixar de comprar aparece aqui quando estiver calculado.".

#### Scenario: Profile API failure

- **WHEN** the API answers the profile with a server error
- **THEN** the portal shows "Não foi possível carregar o cliente. Tente de novo." and "Tentar de novo"

#### Scenario: Churn risk not available yet

- **WHEN** the profile has no risk
- **THEN** the profile shows "O risco de deixar de comprar aparece aqui quando estiver calculado."

#### Scenario: High churn risk

- **WHEN** the profile has a high risk with "Está há 75 dias sem comprar." calculated at 07/12/2026 06:00 in Recife
- **THEN** the card shows "Risco alto", "Motivo principal" with "Está há 75 dias sem comprar.", "Calculado em 07/12/2026 06:00", and under "Contato" "Contato até 09/12/2026"

#### Scenario: Low churn risk

- **WHEN** the profile has a low risk with "Compra no ritmo de sempre."
- **THEN** the card shows "Risco baixo" and "Compra no ritmo de sempre.", without "Contato", and the profile does not read the clients at risk

#### Scenario: Segment changed after the calculation

- **WHEN** the profile's segment is "Revenda" and the clients at risk list has the client under "Construtora"
- **THEN** the card shows the client's contact state, and the list was asked without `segmento`

#### Scenario: Outdated risk while recording from the profile

- **WHEN** a GERENTE records the contact from the profile, the API answers 409 `RISCO_DESATUALIZADO` (or 404), and the list read again no longer has the client
- **THEN** the card shows "O risco foi recalculado. Atualize a lista." and the profile is read again

#### Scenario: Outdated risk and the profile read again without a high or medium band

- **WHEN** a GERENTE records the contact from the profile, the API answers 409 `RISCO_DESATUALIZADO` (or 404), and the profile read again has a low band, or no risk
- **THEN** the card shows the new band (or "O risco de deixar de comprar aparece aqui quando estiver calculado.") and still shows "O risco foi recalculado. Atualize a lista.", which keeps the focus

#### Scenario: Contact already recorded while recording from the profile

- **WHEN** a GERENTE records the contact from the profile and the API answers 409 `CONTATO_JA_REGISTRADO`
- **THEN** the card shows "O contato deste cliente já foi registrado." with the contact the list read again has, and the profile is read again
