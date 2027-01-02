/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ExitCode } from '../../../../../../src/Valkyrja/Cli/Interaction/Enum/ExitCode.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ExitCode', () => {
    it.each([
        [ExitCode.SUCCESS, 0],
        [ExitCode.ERROR, 1],
        [ExitCode.USAGE_ERROR, 64],
        [ExitCode.DATA_ERROR, 65],
        [ExitCode.NO_INPUT, 66],
        [ExitCode.NO_USER, 67],
        [ExitCode.UNAVAILABLE, 69],
        [ExitCode.SOFTWARE_ERROR, 70],
        [ExitCode.OS_ERROR, 71],
        [ExitCode.OS_FILE_ERROR, 72],
        [ExitCode.CANT_CREATE, 73],
        [ExitCode.IO_ERROR, 74],
        [ExitCode.TEMP_FAIL, 75],
        [ExitCode.PROTOCOL_ERROR, 76],
        [ExitCode.NO_PERMISSION, 77],
        [ExitCode.CONFIG_ERROR, 78],
        [ExitCode.AUTO_EXIT, 255],
    ])('holds its sysexits value', (code, value) => {
        expect(code).toBe(value);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.enum.exit-code.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                VectorAssertFixture.getNamedValue(ExitCode, input),
            );
        },
    );
});
