#!/usr/bin/env bash
# Sourced helper: a host folder path that the Docker daemon can mount.
#
# On Windows, Git Bash (MSYS) rewrites arguments that look like Unix paths.
# Scripts that pass container paths (`/app/x`, `/run/secrets`) therefore set
# MSYS_NO_PATHCONV=1 — but then the HOST side of `-v <host>:<container>` stays
# a Git Bash path such as /tmp/x, which the Docker daemon cannot mount. The
# host side must be converted to a Windows path explicitly. On Linux and macOS
# the path is returned as it is.
#
# Usage (in a script):
#   . "$(dirname "$0")/docker-mount-path.sh"
#   export MSYS_NO_PATHCONV=1   # keep container paths as written
#   docker run --rm -v "$(docker_mount_path "$WORK_DIR"):/work:ro" image:tag@sha256:...

docker_mount_path() {
  local path="${1:?usage: docker_mount_path <host path>}"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -m "$path"
  else
    printf '%s\n' "$path"
  fi
}
