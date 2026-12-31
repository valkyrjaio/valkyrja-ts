/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ComponentProviderContract } from '../../../../../../../src/Valkyrja/Cli/Application/Provider/Contract/ComponentProviderContract.ts';

describe('Cli ComponentProviderContract', () => {
    it('instanceOf is true for an object exposing getComponentProviders and getCliProviders', () => {
        expect(
            ComponentProviderContract.instanceOf({
                getComponentProviders: (): null => null,
                getCliProviders: (): never[] => [],
            }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getComponentProviders alone', () => {
        expect(ComponentProviderContract.instanceOf({ getComponentProviders: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getCliProviders alone', () => {
        expect(ComponentProviderContract.instanceOf({ getCliProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(ComponentProviderContract.instanceOf(null)).toBe(false);
        expect(ComponentProviderContract.instanceOf('getCliProviders')).toBe(false);
    });
});
