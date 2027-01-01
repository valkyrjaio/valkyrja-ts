/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliConfig } from '../../../../../src/Valkyrja/Application/Data/CliConfig.ts';

describe('CliConfig', () => {
    it('has no default key', () => {
        expect(new CliConfig().key).toBe('');
    });
});
