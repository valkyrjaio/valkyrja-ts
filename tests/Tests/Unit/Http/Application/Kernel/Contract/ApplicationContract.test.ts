/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationContract } from '../../../../../../../src/Valkyrja/Http/Application/Kernel/Contract/ApplicationContract.ts';

describe('Http ApplicationContract', () => {
    it('instanceOf is true for an object exposing getContainer and getHttpProviders', () => {
        expect(
            ApplicationContract.instanceOf({ getContainer: (): null => null, getHttpProviders: (): never[] => [] }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getContainer alone', () => {
        expect(ApplicationContract.instanceOf({ getContainer: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getHttpProviders alone', () => {
        expect(ApplicationContract.instanceOf({ getHttpProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(ApplicationContract.instanceOf(null)).toBe(false);
        expect(ApplicationContract.instanceOf('getHttpProviders')).toBe(false);
    });
});
