/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { EventDataContract } from '../../../../../../src/Valkyrja/Event/Data/Contract/EventDataContract.ts';

describe('EventDataContract', () => {
    it('instanceOf is true for an object exposing getEvents', () => {
        expect(EventDataContract.instanceOf({ getEvents: (): object => ({}) })).toBe(true);
    });

    it('instanceOf is false for non-matching values', () => {
        expect(EventDataContract.instanceOf(null)).toBe(false);
        expect(EventDataContract.instanceOf({})).toBe(false);
        expect(EventDataContract.instanceOf('getEvents')).toBe(false);
    });
});
