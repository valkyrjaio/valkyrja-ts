/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { OptionShortName } from '../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionShortName.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('OptionShortName', () => {
    it.for(VectorLoaderFixture.provide('cli.routing.constant.option-short-name.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                VectorAssertFixture.getNamedValue(OptionShortName, input),
            );
        },
    );
});
