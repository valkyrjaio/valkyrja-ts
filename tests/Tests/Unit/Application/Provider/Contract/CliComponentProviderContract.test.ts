/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/CliComponentProviderContract.ts';

describe('CliComponentProviderContract', () => {
    it('instanceOf is true for an object exposing getComponentProviders and getCliProviders', () => {
        expect(
            CliComponentProviderContract.instanceOf({
                getComponentProviders: (): null => null,
                getCliProviders: (): never[] => [],
            }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getComponentProviders alone', () => {
        expect(CliComponentProviderContract.instanceOf({ getComponentProviders: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getCliProviders alone', () => {
        expect(CliComponentProviderContract.instanceOf({ getCliProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(CliComponentProviderContract.instanceOf(null)).toBe(false);
        expect(CliComponentProviderContract.instanceOf('getCliProviders')).toBe(false);
    });
});
