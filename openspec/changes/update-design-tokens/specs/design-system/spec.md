## ADDED Requirements

### Requirement: Home Screen icon

The portal SHALL declare a Home Screen icon, so that adding it to the Home Screen of an iPhone shows the DistriLux logo on Marinho instead of a generic icon.

#### Scenario: Icon declared

- **WHEN** the portal page is served
- **THEN** it declares a touch icon at `/apple-touch-icon.png`

#### Scenario: Icon image

- **WHEN** the touch icon image is read
- **THEN** it is 180 × 180 pixels, square, with a Marinho `#0E2A5C` background
