# CHARGEPULSE decision log (ADRs)

| ID | Date | Decision | Status | Alternatives considered | Rationale |
| --- | --- | --- | --- | --- | --- |
| ADR-001 | 2026-11-08 | Software-first. The universal layer is a normalized `ChargeState` model with source adapters, not a universal hardware device | Accepted | Cable-first; adapter-first; EV-hardware-first | Battery % is held by device or vehicle software. Power-path hardware cannot see it (feasibility study, section 1, Q4) |
| ADR-002 | 2026-11-08 | MVP is an Android app plus an ESP32-C3 BLE Hub. The iOS route is a separate technical spike | Accepted | iOS-first; EV-first; industrial-first | Fastest real prototype. Android exposes SoC to apps. iOS background limits are not yet verified |
| ADR-003 | open | Mobile framework for v1 (Kotlin+Swift vs Flutter vs React Native) | Deferred to the day-90 gate | 3 options in study D.6 | Depends on the result of the iOS spike and on the team's skills |
| ADR-004 | 2026-11-08 | Drop the cable and adapter as lead products. Never place hardware in the EV power path | Accepted | Build a PD-sniffing cable; inline EV meter | Commodity market, no SoC access, safety and certification burden |
| ADR-005 | 2026-11-08 | EV support comes via aggregator or OEM APIs with read-only scopes, in Phase 3, B2B-first | Proposed | Direct OEM integrations; OCPP-only; consumer EV app | Per-vehicle API cost makes a low-priced consumer subscription unviable |
| ADR-006 | 2026-11-08 | No public disclosure of the candidate invention areas (study C.3) before counsel review | Accepted | Publish openly for marketing | Many jurisdictions have no grace period for public disclosure before filing |
