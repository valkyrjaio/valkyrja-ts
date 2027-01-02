/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ContainerDataContract } from '../../../../../../src/Valkyrja/Container/Data/Contract/ContainerDataContract.ts';

describe('ContainerDataContract', () => {
    it('instanceOf is true for an object exposing getAliases', () => {
        expect(ContainerDataContract.instanceOf({ getAliases: (): object => ({}) })).toBe(true);
    });

    it('instanceOf is false for non-matching values', () => {
        expect(ContainerDataContract.instanceOf(null)).toBe(false);
        expect(ContainerDataContract.instanceOf({})).toBe(false);
        expect(ContainerDataContract.instanceOf('getAliases')).toBe(false);
    });
});
