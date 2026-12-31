/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';

describe('CliApplicationServiceId', () => {
    it('exposes the Cli application service id', () => {
        expect(CliApplicationServiceId.ApplicationContract).toBe('Valkyrja.Cli.Application.Kernel.ApplicationContract');
    });
});
