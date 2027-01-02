/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { OptionName } from '../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionName.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('OptionName', () => {
    it.for(VectorLoaderFixture.provide('cli.routing.constant.option-name.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                VectorAssertFixture.getNamedValue(OptionName, input),
            );
        },
    );
});
