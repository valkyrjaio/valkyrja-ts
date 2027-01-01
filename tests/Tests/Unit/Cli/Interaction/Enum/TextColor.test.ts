/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { TextColor, textColorDefault } from '../../../../../../src/Valkyrja/Cli/Interaction/Enum/TextColor.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('TextColor', () => {
    it.for(VectorLoaderFixture.provide('cli.interaction.enum.text-color.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                VectorAssertFixture.getNamedValue(TextColor, input),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.enum.text-color.get-default'))(
        'get-default: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                VectorAssertFixture.getNamedValue(TextColor, input);
                return textColorDefault();
            });
        },
    );
});
