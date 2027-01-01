/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpConfig } from '../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';

describe('HttpConfig', () => {
    it('has no default key', () => {
        expect(new HttpConfig().key).toBe('');
    });

    it('limits a request body to 8 MiB by default', () => {
        expect(new HttpConfig().requestBodyLimit).toBe(8_388_608);
    });

    it('writes the generated data below the provider directory of the application', () => {
        const config = new HttpConfig();

        expect(config.dataPath).toBe('App/Provider/Data');
        expect(config.dataNamespace).toBe('App/Provider/Data');
    });
});
