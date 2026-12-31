/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/HttpApplicationContract.ts';

describe('HttpApplicationContract', () => {
    it('instanceOf is true for an object exposing getContainer and getHttpProviders', () => {
        expect(
            HttpApplicationContract.instanceOf({ getContainer: (): null => null, getHttpProviders: (): never[] => [] }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getContainer alone', () => {
        expect(HttpApplicationContract.instanceOf({ getContainer: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getHttpProviders alone', () => {
        expect(HttpApplicationContract.instanceOf({ getHttpProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(HttpApplicationContract.instanceOf(null)).toBe(false);
        expect(HttpApplicationContract.instanceOf('getHttpProviders')).toBe(false);
    });
});
