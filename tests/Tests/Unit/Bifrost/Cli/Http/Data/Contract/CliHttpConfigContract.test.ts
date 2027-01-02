/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliHttpConfigContract } from '../../../../../../../../src/Valkyrja/Bifrost/Cli/Http/Data/Contract/CliHttpConfigContract.ts';
import { HttpConfig } from '../../../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';

describe('CliHttpConfigContract', () => {
    it('instanceOf is true for an object whose httpConfig is an Http config', () => {
        expect(CliHttpConfigContract.instanceOf({ httpConfig: new HttpConfig() })).toBe(true);
    });

    it('instanceOf is false when httpConfig is not an Http config', () => {
        expect(CliHttpConfigContract.instanceOf({ httpConfig: {} })).toBe(false);
        expect(CliHttpConfigContract.instanceOf({ httpConfig: null })).toBe(false);
    });

    it('instanceOf is false for an object without httpConfig', () => {
        expect(CliHttpConfigContract.instanceOf({})).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(CliHttpConfigContract.instanceOf(null)).toBe(false);
        expect(CliHttpConfigContract.instanceOf('httpConfig')).toBe(false);
    });
});
