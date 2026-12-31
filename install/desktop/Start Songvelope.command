#!/bin/bash
# Starts the Songvelope server on the Mac: double-click it.
# The same as "Songvelope starten.command", which also explains the rest.
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/Songvelope starten.command" "$@"
