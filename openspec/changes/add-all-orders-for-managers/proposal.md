## Why

Sales managers and finance need to follow orders across portfolios before the finance approval workflow ships. The FRONT-06 list and detail already provide the presentation.

## What Changes

- Extend the existing order list with a salesperson field and server-side filter for the sales manager and finance.
- Give finance read access to order details, including from the customer profile.
- Send the manager to the order list after saving a draft and keep filtered back navigation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Shared listing, salesperson filtering, read-only detail, and draft exit.
- `auth`: Order navigation and finance route permissions.
- `customers`: Finance links to read-only order detail from the profile.

## Impact

The frontend uses BACK-10 `GET /pedidos` and `GET /pedidos/vendedores` with the existing session. The backend owns portfolio access under RN-08. Finance approval and rejection remain in FRONT-16.
