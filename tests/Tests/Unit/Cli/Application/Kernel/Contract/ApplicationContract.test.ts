/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationContract } from '../../../../../../../src/Valkyrja/Cli/Application/Kernel/Contract/ApplicationContract.ts';

describe('Cli ApplicationContract', () => {
    it('instanceOf is true for an object exposing getContainer and getCliProviders', () => {
        expect(
            ApplicationContract.instanceOf({ getContainer: (): null => null, getCliProviders: (): never[] => [] }),
        ).toBe(true);
    });

    it('instanceOf is false for an object exposing getContainer alone', () => {
        expect(ApplicationContract.instanceOf({ getContainer: (): null => null })).toBe(false);
    });

    it('instanceOf is false for an object exposing getCliProviders alone', () => {
        expect(ApplicationContract.instanceOf({ getCliProviders: (): never[] => [] })).toBe(false);
    });

    it('instanceOf is false for non-objects', () => {
        expect(ApplicationContract.instanceOf(null)).toBe(false);
        expect(ApplicationContract.instanceOf('getCliProviders')).toBe(false);
    });
});
