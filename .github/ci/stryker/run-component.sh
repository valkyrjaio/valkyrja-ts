#!/usr/bin/env bash
#
# This file is part of the Valkyrja Framework package.
#
# Copyright (c) 2016-present Melech Mizrachi
#
# Released under the MIT License. See LICENSE.md for details.
#
# ---------------------------------------------------------------------------
# Mutation test one component.
#
# The initial test run and the mutants use only the tests of the component, so a component that
# fails or takes too long never affects another one.
#
# Usage:
#     ./run-component.sh <Component> [stryker options]
#
# Environment:
#     MUTATION_BUILD    The directory that gets one directory for each component, with its reports
#                       and temporary files (default: `build` beside this script).
#     MUTATION_TIMEOUT  The seconds added to the time limit of one mutant (default: 10).
#     THREADS           The number of parallel mutants (default: 4).
set -euo pipefail

component="${1:?Name the component to test}"
shift

stryker_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$stryker_dir/../../.." && pwd)"

# The name becomes part of a path that this script deletes
if [[ ! "$component" =~ ^[A-Za-z]+$ || ! -d "$root/src/Valkyrja/$component" ]]; then
  echo "$component is not a component of src/Valkyrja." >&2
  exit 1
fi

build="${MUTATION_BUILD:-$stryker_dir/build}/$component"

rm -rf "$build"
mkdir -p "$build"
build="$(cd "$build" && pwd)"

has_tests=false
for path in "$root"/tests/Tests/{Unit,Functional}/"$component"{,.test.ts}; do
  [[ -e "$path" ]] && has_tests=true
done

# Stryker fails on an empty test suite
if [[ "$has_tests" == false ]]; then
  echo "$component has no tests, so there is nothing to mutate."
  exit 0
fi

export MUTATION_COMPONENT="$component" MUTATION_BUILD="$build"

cd "$root"
"$stryker_dir/node_modules/.bin/stryker" run "$stryker_dir/stryker.config.js" "$@" 2>&1 | tee "$build/stryker.log"
