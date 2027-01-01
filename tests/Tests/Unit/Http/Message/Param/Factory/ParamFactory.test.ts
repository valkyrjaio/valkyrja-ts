/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParamFactory } from '../../../../../../../src/Valkyrja/Http/Message/Param/Factory/ParamFactory.ts';

describe('ParamFactory', () => {
    it('gives nothing for no pairs', () => {
        expect(ParamFactory.getGrouped([])).toStrictEqual({});
    });

    it('keeps every value of a repeated name in order', () => {
        const params = ParamFactory.getGrouped([
            ['a', '2'],
            ['b', ''],
            ['a', '1'],
            ['a', '2'],
        ]);

        expect(params).toStrictEqual({ a: ['2', '1', '2'], b: [''] });
    });

    it('takes the name of an object member as a plain name', () => {
        const params = ParamFactory.getGrouped([
            ['__proto__', '1'],
            ['constructor', '2'],
            ['__proto__', '3'],
        ]);

        expect(Object.getPrototypeOf(params)).toBe(Object.prototype);
        expect(Object.entries(params)).toStrictEqual([
            ['__proto__', ['1', '3']],
            ['constructor', ['2']],
        ]);
    });
});
