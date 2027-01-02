/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliRoutingDataContract } from '../../../../../../../src/Valkyrja/Cli/Routing/Data/Contract/CliRoutingDataContract.ts';

describe('CliRoutingDataContract', () => {
    it('instanceOf is true for an object exposing getRoutes', () => {
        expect(CliRoutingDataContract.instanceOf({ getRoutes: (): object => ({}) })).toBe(true);
    });

    it('instanceOf is false for non-matching values', () => {
        expect(CliRoutingDataContract.instanceOf(null)).toBe(false);
        expect(CliRoutingDataContract.instanceOf({})).toBe(false);
        expect(CliRoutingDataContract.instanceOf('getRoutes')).toBe(false);
    });
});
