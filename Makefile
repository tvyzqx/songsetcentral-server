# Feste PocketBase-Version; die Prüfsummen stehen in tool/server/pocketbase.sha256.
PB_VERSION ?= 0.42.3

.PHONY: test analyze rules-golden api-docs

analyze:
	cd server && dart analyze --fatal-infos

test:
	cd server && dart test -j 4

# Nach einer Regel- oder Feldänderung: Golden-Datei neu schreiben und den Unterschied lesen.
rules-golden:
	cd server && SSC_UPDATE_GOLDEN=1 dart test test/rules_golden_test.dart

# Danach die Beschreibung der Schnittstelle (docs/schnittstelle) neu erzeugen.
api-docs:
	cd server && SSC_UPDATE_GOLDEN=1 dart test test/api_description_test.dart
