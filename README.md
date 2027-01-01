# Songvelope-Zentrale

Server für [Songvelope](https://github.com/tvyzqx/Songvelope): Gruppen, Stücke, Fassungen und Setlisten für Bands,
Chöre, Orchester, Vereine und Einzelpersonen, auf dem eigenen Computer. Die App funktioniert auch ohne ihn.

- **Einrichten:** [Anleitung](docs/anleitung/installation.de.md) · [Guide in English](docs/anleitung/installation.en.md) · [Español](docs/anleitung/installation.es.md) · [Français](docs/anleitung/installation.fr.md) · [Italiano](docs/anleitung/installation.it.md)
- **Betreiben:** [Betrieb](docs/anleitung/betrieb.de.md) · [Umzug](docs/anleitung/umzug.de.md) · [Notfall](docs/anleitung/notfall.de.md) · [Running](docs/anleitung/betrieb.en.md) · [Moving](docs/anleitung/umzug.en.md) · [Emergency](docs/anleitung/notfall.en.md)
- **Verantwortung:** Wer eine Zentrale betreibt, ist für sie und ihre Inhalte verantwortlich: [Hinweise für Betreiber](docs/anleitung/rechtliches.de.md) · [Notes for operators](docs/anleitung/rechtliches.en.md)
- **Schnittstelle:** [Beschreibung](docs/schnittstelle/README.md), erzeugt aus dem Server
- **Bauen:** `APP_DIR=/pfad/zu/Songvelope tool/release/build-all.sh` (Pakete für Linux, macOS, Windows; `IMAGE=1` auch das Docker-Image)
- **Entwickeln:** `AGENTS.md`, `docs/KONZEPT.md`, `docs/ENTSCHEIDUNGEN.md`, `make test`

Auf Basis von [PocketBase](https://pocketbase.io) und dem Server von [setDING](https://github.com/setDING/setDING) (beide MIT),
siehe `HERKUNFT.md` und `THIRD_PARTY_NOTICES.md`.

**Lizenz:** Server MIT (`LICENSE`). Die mitgelieferte Web-App steht unter MIT mit Commons Clause: nutzen, selbst installieren
und verändern ist frei, auch in Firmen, verkaufen nicht (`tool/server-dist/LICENSE-app.txt`).
