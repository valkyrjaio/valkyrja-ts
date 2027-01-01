/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpConfig } from '../../../../../src/Valkyrja/Application/Data/HttpConfig.ts';

describe('HttpConfig', () => {
    it('has no default key', () => {
        expect(new HttpConfig().key).toBe('');
    });

    it('writes the generated data below the provider directory of the application', () => {
        const config = new HttpConfig();

        expect(config.dataPath).toBe('App/Provider/Data');
        expect(config.dataNamespace).toBe('App/Provider/Data');
    });
});
