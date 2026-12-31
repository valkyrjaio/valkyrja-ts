/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/HttpComponentProviderContract.ts';

describe('HttpComponentProviderContract', () => {
    it('instanceOf is true for an object exposing getComponentProviders and getHttpProviders', () => {
        expect(
            HttpComponentProviderContract.instanceOf({
                getComponentProviders: (): null => null,
                getHttpProviders: (): never[] => [],
            }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getComponentProviders alone', () => {
        expect(HttpComponentProviderContract.instanceOf({ getComponentProviders: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getHttpProviders alone', () => {
        expect(HttpComponentProviderContract.instanceOf({ getHttpProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(HttpComponentProviderContract.instanceOf(null)).toBe(false);
        expect(HttpComponentProviderContract.instanceOf('getHttpProviders')).toBe(false);
    });
});
