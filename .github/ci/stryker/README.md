# StrykerJS

StrykerJS changes the source code in small ways and runs the tests against each change. A change
that no test notices is a surviving mutant, and it shows a gap that line coverage cannot show.

Name one component for each run:

```bash
npm run stryker -- Validation
```

The reports are in `.github/ci/stryker/build/<Component>`. `stryker.html` shows each surviving
mutant in its source file, and `stryker.log` lists them with their diffs.

`run-component.sh` states the environment variables that change a run. Set `VALKYRJA_VECTORS_PATH`
to an architecture checkout at the revision that `parity.json` pins. StrykerJS does not start for a
component with vector tests when the variable is missing.

Warning: StrykerJS counts a timeout as a caught mutant. A busy computer causes false timeouts, so
run nothing heavy beside it, and read the timeouts in the report.
