#!/usr/bin/env bash
# Build time only (Dockerfile, stage "modules"): downloads every function's imports (esm.sh,
# npm, deno.land) into DENO_DIR with the plain Deno CLI, the same Deno version the functions
# runtime embeds. The runtime itself is not started during the build: on Shipholm's build node
# it died with a bus error in more than half of the builds.
# Usage: bake-modules.sh <functions dir>   (DENO_DIR set by the caller)
set -euo pipefail
: "${DENO_DIR:?}"
mapfile -t entries < <(find "$1" -mindepth 2 -maxdepth 2 -name index.ts | sort)
[[ ${#entries[@]} -gt 0 ]] || { echo "no functions under $1" >&2; exit 1; }
for ((i = 0; i < ${#entries[@]}; i += 10)); do
  deno cache --quiet "${entries[@]:i:10}" || { echo "trying those once more" >&2; sleep 5; deno cache --quiet "${entries[@]:i:10}"; }
done
chmod -R a+rX "$DENO_DIR"
echo "cached the imports of ${#entries[@]} functions: $(du -sh "$DENO_DIR" | cut -f1)"
