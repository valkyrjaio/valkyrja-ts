/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpRoutingDataContract } from '../../../../../../../src/Valkyrja/Http/Routing/Data/Contract/HttpRoutingDataContract.ts';

describe('HttpRoutingDataContract', () => {
    it('instanceOf is true for an object exposing getDynamicPaths', () => {
        expect(HttpRoutingDataContract.instanceOf({ getDynamicPaths: (): object => ({}) })).toBe(true);
    });

    it('instanceOf is false for non-matching values', () => {
        expect(HttpRoutingDataContract.instanceOf(null)).toBe(false);
        expect(HttpRoutingDataContract.instanceOf({})).toBe(false);
        expect(HttpRoutingDataContract.instanceOf('getDynamicPaths')).toBe(false);
    });
});
