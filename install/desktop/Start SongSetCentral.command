#!/bin/bash
# Starts the SongSetCentral server on the Mac: double-click it.
# The same as "SongSetCentral starten.command", which also explains the rest.
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/SongSetCentral starten.command" "$@"
