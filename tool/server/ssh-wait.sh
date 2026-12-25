#!/usr/bin/env bash
# Opens the SSH connection to a server before a deploy changes anything, and
# tries again when ssh itself fails (#1774): the first connection of
# `make server-release` was reset twice on the network path ("Connection reset
# by … port 22") although the server was reachable. With the Makefile's
# ControlMaster options the connection opened here is the one the deploy uses.
#
#   ssh-wait.sh <target>
#
# Environment:
#   SSH                 ssh command (default: ssh)
#   SSH_CONNECT_TRIES   attempts (default: 5)
#   SSH_CONNECT_PAUSE   seconds between two attempts (default: 5)
#
# Only ssh's own failure (exit code 255: no connection) is tried again; any
# other failure ends at once with its exit code.
set -euo pipefail

target="${1:?usage: ssh-wait.sh <target>}"
SSH="${SSH:-ssh}"
tries="${SSH_CONNECT_TRIES:-5}"
pause="${SSH_CONNECT_PAUSE:-5}"

for ((attempt = 1; ; attempt++)); do
  status=0
  # shellcheck disable=SC2086 # SSH may carry options
  $SSH "$target" true || status=$?
  [ "$status" -eq 0 ] && exit 0
  [ "$status" -eq 255 ] || exit "$status"
  if [ "$attempt" -ge "$tries" ]; then
    echo "ssh-wait: no SSH connection to $target after $tries attempts" >&2
    exit 255
  fi
  echo "ssh-wait: no SSH connection to $target (attempt $attempt of $tries), trying again in $pause s" >&2
  sleep "$pause"
done
