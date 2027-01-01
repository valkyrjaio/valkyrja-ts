/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Style, styleDefault } from '../../../../../../src/Valkyrja/Cli/Interaction/Enum/Style.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('Style', () => {
    it('maps each style to its reset code', () => {
        expect(styleDefault(Style.BOLD)).toBe(22);
        expect(styleDefault(Style.UNDERSCORE)).toBe(24);
        expect(styleDefault(Style.BLINK)).toBe(25);
        expect(styleDefault(Style.INVERSE)).toBe(27);
        expect(styleDefault(Style.CONCEAL)).toBe(28);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.enum.style.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                VectorAssertFixture.getNamedValue(Style, input),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.enum.style.get-default'))(
        'get-default: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                styleDefault(VectorAssertFixture.getNamedValue(Style, input)),
            );
        },
    );
});
