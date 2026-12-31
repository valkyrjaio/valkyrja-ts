/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliHttpServiceId } from '../../../../../../src/Valkyrja/Cli/Http/Constant/CliHttpServiceId.ts';

describe('CliHttpServiceId', () => {
    it('exposes the Cli Http config service id', () => {
        expect(CliHttpServiceId.CliHttpConfigContract).toBe('Valkyrja.Cli.Http.Data.CliHttpConfigContract');
    });
});
