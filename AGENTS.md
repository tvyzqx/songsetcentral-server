# AGENTS.md – Zentrale für SongSetCentral

- Zuerst lesen: `docs/FORTSCHRITT.md`, `docs/KONZEPT.md`, `docs/ENTSCHEIDUNGEN.md`, `server/AGENTS.md`.
- Rechte setzt immer der Server durch und jede Regel hat einen Test direkt über die Schnittstelle, auch als fremder Nutzer und ohne Anmeldung.
- `make analyze` ohne Meldungen, gezielte Tests beim Arbeiten, `make test` vor dem Push. Nach Regeländerungen `make rules-golden` und den Unterschied lesen.
- Bestehende Migrationen nach einer Veröffentlichung nie ändern.
- Direkt auf `main` pushen (Vorgabe Thomas, 2026-12-25), vorher Tests grün, nie `--force`. `LICENSE`, `THIRD_PARTY_NOTICES.md` und `HERKUNFT.md` bleiben.
- Keine Geheimnisse in Code, Protokoll oder Tests; nur gemeinfreie Musik.
