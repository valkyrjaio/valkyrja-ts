/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const component = process.env.MUTATION_COMPONENT;

export default defineConfig({
    test: {
        root: fileURLToPath(new URL('../../../', import.meta.url)),
        include: [`tests/Tests/{Unit,Functional}/${component}{.test.ts,/**/*.test.ts}`],
    },
});
