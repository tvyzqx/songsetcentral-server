# Fortschritt

**Status: in Arbeit seit 2026-12-25 08:00** (bei „frei“ darf eine neue Sitzung beginnen)

| Etappe | Stand | Beleg |
|---|---|---|
| E0 Übernahme setDING-Server | fertig | 737 Tests grün, 2 übersprungen (Aktualisierung von einer Vorversion, braucht alte Pakete) – `docs/belege/e0-server.txt` |
| E1 MusicXML, 10 MB, Umbenennung | in Arbeit | |

- App: Worktree `/opt/songsetcentral-zentrale`, Zweig `feature/eigene-zentrale`
- Server: `/opt/songsetcentral-server`, Zweig `feature/zentrale`; `main` = unveränderte Übernahme
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (braucht `zip` aus `/root/arbeit-ssc-neutral/werkzeug`, nicht installiert)
- Umgebung: `. /opt/toolchains/env.sh`

**Nächster Schritt:** E2 (Freigaben, Fassungen)

Aufzuräumen am Ende: `/root/arbeit-ssc-neutral/werkzeug`, `/root/.cache/songsetcentral`, `/root/.cache/setding`
