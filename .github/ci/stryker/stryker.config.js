/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

const component = process.env.MUTATION_COMPONENT;
const build = process.env.MUTATION_BUILD;

export default {
    mutate: [`src/Valkyrja/${component}/**/*.ts`],
    ignorePatterns: ['.github/ci/stryker/build', '.worktrees'],
    testRunner: 'vitest',
    // Stryker looks for a plugin beside the working directory, which is the root of the repository.
    plugins: [import.meta.resolve('@stryker-mutator/vitest-runner')],
    vitest: {
        configFile: '.github/ci/stryker/vitest.config.ts',
        related: false,
    },
    concurrency: Number(process.env.THREADS ?? 4),
    timeoutMS: 1000 * Number(process.env.MUTATION_TIMEOUT ?? 10),
    reporters: ['clear-text', 'html', 'json'],
    clearTextReporter: { allowColor: false, logTests: false, reportTests: false },
    htmlReporter: { fileName: `${build}/stryker.html` },
    jsonReporter: { fileName: `${build}/stryker.json` },
    tempDirName: `${build}/tmp`,
};
