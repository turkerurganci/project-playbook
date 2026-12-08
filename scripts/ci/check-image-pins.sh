#!/usr/bin/env bash
# Checks that every container image a build file uses is pinned.
#
# A floating tag (`latest`, `node:22`) or a single download source breaks a
# build the day the upstream moves or goes down; retrying does not save a long
# outage. Pinned means: version tag AND digest, `name:tag@sha256:<64 hex>`.
#
# Scanned files (under the given paths, default: the repository root):
#   Dockerfile, Dockerfile.*, *.Dockerfile, *.dockerfile
#   compose.y(a)ml, compose.*.y(a)ml, docker-compose*.y(a)ml
#
# Findings (exit 1):
#   - FROM with an image that is not name:tag@sha256:<digest>
#     (allowed: `scratch`, and a stage named earlier in the same file by AS)
#   - FROM or image: whose image comes from a variable ($IMAGE) — cannot be
#     verified here; pin it in the file or check it where it is set
#   - compose `image:` that is not name:tag@sha256:<digest>
#   - the word `latest` on a non-comment line
# No build file found: exit 0 with a notice (nothing to check yet).
#
# Usage: bash scripts/ci/check-image-pins.sh [path...]
# Typical use: first command of PACKAGE_BUILD_CMD in .github/ci-commands.env.

set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
if [ "$#" -eq 0 ]; then
  set -- "$ROOT"
fi

PIN_RE='^[A-Za-z0-9._/:-]+:[A-Za-z0-9._-]+@sha256:[0-9a-f]{64}$'
FINDINGS=0

finding() {
  echo "  - $1"
  FINDINGS=$((FINDINGS + 1))
}

FILES="$(find "$@" -type d \( -name .git -o -name node_modules \) -prune -o -type f \( \
  -name 'Dockerfile' -o -name 'Dockerfile.*' -o -name '*.Dockerfile' -o -name '*.dockerfile' -o \
  -name 'compose.yml' -o -name 'compose.yaml' -o -name 'compose.*.yml' -o -name 'compose.*.yaml' -o \
  -name 'docker-compose*.yml' -o -name 'docker-compose*.yaml' \) -print 2>/dev/null | sort)"

if [ -z "$FILES" ]; then
  echo "check-image-pins: no Dockerfile or compose file found — nothing to check."
  exit 0
fi

while IFS= read -r file; do
  [ -n "$file" ] || continue
  stages=" "
  lineno=0
  while IFS= read -r line || [ -n "$line" ]; do
    lineno=$((lineno + 1))
    line="${line%$'\r'}"
    # Skip comment lines.
    case "$(printf '%s' "$line" | sed -E 's/^[[:space:]]+//')" in
      '#'*) continue ;;
    esac
    if printf '%s\n' "$line" | grep -qiw -- 'latest'; then
      finding "$file:$lineno: 'latest' — pin by version tag and digest"
    fi
    case "$file" in
      *ockerfile*)
        if printf '%s\n' "$line" | grep -qiE '^[[:space:]]*FROM[[:space:]]'; then
          # FROM [--platform=...] <image> [AS <stage>]
          rest="$(printf '%s\n' "$line" | sed -E 's/^[[:space:]]*[Ff][Rr][Oo][Mm][[:space:]]+//; s/--[A-Za-z-]+=[^[:space:]]+[[:space:]]+//g')"
          image="$(printf '%s\n' "$rest" | awk '{print $1}')"
          stage="$(printf '%s\n' "$rest" | awk 'tolower($2) == "as" {print $3}')"
          if [ "$image" = "scratch" ] || [[ "$stages" == *" $image "* ]]; then
            :
          elif [[ "$image" == *'$'* ]]; then
            finding "$file:$lineno: FROM image comes from a variable ($image) — pin it where it is set"
          elif ! printf '%s\n' "$image" | grep -qE "$PIN_RE"; then
            finding "$file:$lineno: FROM '$image' is not pinned (want name:tag@sha256:<digest>)"
          fi
          [ -n "$stage" ] && stages="$stages$stage "
        fi
        ;;
      *)
        if printf '%s\n' "$line" | grep -qE '^[[:space:]]*image:[[:space:]]*'; then
          image="$(printf '%s\n' "$line" | sed -E 's/^[[:space:]]*image:[[:space:]]*//; s/[[:space:]]+#.*$//; s/[[:space:]]+$//; s/^["'"'"']//; s/["'"'"']$//')"
          if [[ "$image" == *'$'* ]]; then
            finding "$file:$lineno: image comes from a variable ($image) — pin it where it is set"
          elif ! printf '%s\n' "$image" | grep -qE "$PIN_RE"; then
            finding "$file:$lineno: image '$image' is not pinned (want name:tag@sha256:<digest>)"
          fi
        fi
        ;;
    esac
  done < "$file"
done <<< "$FILES"

if [ "$FINDINGS" -gt 0 ]; then
  echo "check-image-pins: $FINDINGS finding(s) above."
  exit 1
fi
echo "check-image-pins: ok — every image is pinned by tag and digest, no 'latest'."
