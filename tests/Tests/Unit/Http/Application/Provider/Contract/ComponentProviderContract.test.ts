/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ComponentProviderContract } from '../../../../../../../src/Valkyrja/Http/Application/Provider/Contract/ComponentProviderContract.ts';

describe('Http ComponentProviderContract', () => {
    it('instanceOf is true for an object exposing getComponentProviders and getHttpProviders', () => {
        expect(
            ComponentProviderContract.instanceOf({
                getComponentProviders: (): null => null,
                getHttpProviders: (): never[] => [],
            }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getComponentProviders alone', () => {
        expect(ComponentProviderContract.instanceOf({ getComponentProviders: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getHttpProviders alone', () => {
        expect(ComponentProviderContract.instanceOf({ getHttpProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(ComponentProviderContract.instanceOf(null)).toBe(false);
        expect(ComponentProviderContract.instanceOf('getHttpProviders')).toBe(false);
    });
});
