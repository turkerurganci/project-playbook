#!/usr/bin/env bash
# Self-test for scripts/ci/check-image-pins.sh. Writes one sample build file
# at a time into a temp directory and checks the script's exit code.
#
# Usage: bash scripts/ci/test-check-image-pins.sh

set -uo pipefail

CHECK="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/check-image-pins.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PASS=0
FAIL=0
DIGEST="sha256:$(printf 'a%.0s' $(seq 1 64))"

# check <expected-exit> <label> <file name> <content>
check() {
  local expect="$1" label="$2" name="$3" content="$4" dir code
  dir="$TMP/case"
  rm -rf "$dir"; mkdir -p "$dir"
  printf '%s\n' "$content" > "$dir/$name"
  bash "$CHECK" "$dir" >/dev/null 2>&1
  code=$?
  if [ "$code" = "$expect" ]; then
    PASS=$((PASS + 1)); echo "ok    [$expect] $label"
  else
    FAIL=$((FAIL + 1)); echo "FAIL  expected $expect got $code: $label"
  fi
}

check 0 "pinned FROM"                 "Dockerfile"          "FROM alpine:3.20.3@$DIGEST"
check 0 "pinned FROM with platform"   "Dockerfile"          "FROM --platform=linux/amd64 alpine:3.20.3@$DIGEST AS base"
check 0 "stage reference"             "Dockerfile"          $'FROM alpine:3.20.3@'"$DIGEST"$' AS build\nFROM build'
check 0 "scratch"                     "Dockerfile"          "FROM scratch"
check 0 "comment mentions latest"     "Dockerfile"          $'# never use latest\nFROM alpine:3.20.3@'"$DIGEST"
check 0 "pinned compose image"        "compose.yml"         $'services:\n  db:\n    image: postgres:18.1@'"$DIGEST"
check 0 "quoted pinned compose image" "docker-compose.yml"  $'services:\n  db:\n    image: "postgres:18.1@'"$DIGEST"'"'
check 0 "CRLF pinned FROM"            "Dockerfile"          "FROM alpine:3.20.3@$DIGEST"$'\r'
check 1 "latest tag"                  "Dockerfile"          "FROM alpine:latest"
check 1 "tag without digest"          "Dockerfile"          "FROM alpine:3.20.3"
check 1 "digest without tag"          "Dockerfile"          "FROM alpine@$DIGEST"
check 1 "no tag at all"               "app.Dockerfile"      "FROM alpine"
check 1 "short digest"                "Dockerfile"          "FROM alpine:3.20.3@sha256:abc"
check 1 "image from variable"         "Dockerfile"          $'ARG BASE\nFROM $BASE'
check 1 "unknown stage name"          "Dockerfile"          "FROM builder"
check 1 "compose floating tag"        "compose.yaml"        $'services:\n  db:\n    image: postgres:18'
check 1 "compose latest"              "compose.yml"         $'services:\n  db:\n    image: postgres:latest'
check 1 "latest on a RUN line"        "Dockerfile"          $'FROM alpine:3.20.3@'"$DIGEST"$'\nRUN curl -L https://example.com/tool/latest/tool.tgz | tar xz'

rm -rf "$TMP/case"; mkdir -p "$TMP/case"; printf 'x\n' > "$TMP/case/readme.txt"
if bash "$CHECK" "$TMP/case" >/dev/null 2>&1; then
  PASS=$((PASS + 1)); echo "ok    [0] no build file"
else
  FAIL=$((FAIL + 1)); echo "FAIL  expected 0: no build file"
fi

echo "check-image-pins test: $PASS ok, $FAIL failed"
[ "$FAIL" = 0 ]
