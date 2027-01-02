/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { DynamicRouteContract } from '../../../../../../../src/Valkyrja/Http/Routing/Data/Contract/DynamicRouteContract.ts';

describe('DynamicRouteContract', () => {
    it('instanceOf is true for an object exposing getRegex', () => {
        expect(DynamicRouteContract.instanceOf({ getRegex: (): undefined => undefined })).toBe(true);
    });

    it('instanceOf is false for non-matching values', () => {
        expect(DynamicRouteContract.instanceOf(null)).toBe(false);
        expect(DynamicRouteContract.instanceOf({})).toBe(false);
        expect(DynamicRouteContract.instanceOf('getRegex')).toBe(false);
    });
});
