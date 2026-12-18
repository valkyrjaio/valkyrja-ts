/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/CliApplicationContract.ts';

describe('CliApplicationContract', () => {
    it('instanceOf is true for an object exposing getContainer and getCliProviders', () => {
        expect(
            CliApplicationContract.instanceOf({ getContainer: (): null => null, getCliProviders: (): never[] => [] }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getContainer alone', () => {
        expect(CliApplicationContract.instanceOf({ getContainer: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getCliProviders alone', () => {
        expect(CliApplicationContract.instanceOf({ getCliProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(CliApplicationContract.instanceOf(null)).toBe(false);
        expect(CliApplicationContract.instanceOf('getCliProviders')).toBe(false);
    });
});
