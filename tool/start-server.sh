# shellcheck shell=bash
# Shared by tool/web-test.sh, tool/e2e-test.sh and tool/webdriver.sh
# (sourced): starts a server on a free port (#1321).
#
# A free port is only free when it is chosen: another process (the strands
# of make release-gate run in parallel) can take it before the server binds
# it. Then the server exits with "address already in use" and is started
# again on a new port. A server counts as up only when its own process
# listens on the port (ss) and the port answers, so a server that took the
# port meanwhile is not mistaken for ours. The caller defines die and
# free_port.

# The process of the last start_on_free_port.
started_pid=''

# start_on_free_port VAR WHAT PATH LOG CMD...
#   Starts CMD in the background with every "{port}" in its arguments
#   replaced by the port, its output in LOG, and waits until it answers on
#   http://127.0.0.1:<port>PATH. Sets VAR to the port and started_pid to the
#   process; the caller stops it. Dies when it does not start.
start_on_free_port() {
  local _var="$1" _what="$2" _path="$3" _log="$4"
  shift 4
  # Prefixed: VAR may be any name the caller uses (e.g. port).
  local _attempt _port _pid _arg _i
  local -a _args
  for _attempt in $(seq "${START_ATTEMPTS:-5}"); do
    _port="$(free_port)"
    _args=()
    for _arg in "$@"; do _args+=("${_arg//\{port\}/$_port}"); done
    "${_args[@]}" >"$_log" 2>&1 &
    _pid=$!
    for _i in $(seq 150); do
      kill -0 "$_pid" 2>/dev/null || break
      if _listens "$_pid" "$_port" &&
        curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$_port$_path"; then
        printf -v "$_var" '%s' "$_port"
        # shellcheck disable=SC2034 # read by the caller
        started_pid=$_pid
        return 0
      fi
      sleep 0.1
    done
    if kill -0 "$_pid" 2>/dev/null; then
      kill "$_pid" 2>/dev/null
      wait "$_pid" 2>/dev/null || true
      cat "$_log" >&2
      die "$_what did not start within 15s"
    fi
    wait "$_pid" 2>/dev/null || true
    if grep -qiE 'address (already )?in use' "$_log" && [ "$_attempt" -lt "${START_ATTEMPTS:-5}" ]; then
      continue
    fi
    cat "$_log" >&2
    die "$_what did not start"
  done
}

# _listens PID PORT: whether the process PID listens on PORT. Without ss
# (not part of every system) the answer on the port has to do.
_listens() {
  command -v ss >/dev/null 2>&1 || return 0
  ss -Hltnp "sport = :$2" 2>/dev/null | grep -q "pid=$1,"
}
