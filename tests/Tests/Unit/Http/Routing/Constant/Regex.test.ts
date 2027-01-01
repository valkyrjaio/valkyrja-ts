/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Regex } from '../../../../../../src/Valkyrja/Http/Routing/Constant/Regex.ts';

describe('Regex', () => {
    it('exposes the common path-segment patterns', () => {
        expect(Regex.NUM).toBe('\\d+');
        expect(Regex.ID).toBe(Regex.NUM);
        expect(Regex.SLUG).toBe('[a-zA-Z0-9-]+');
        expect(Regex.ALPHA).toBe('[a-zA-Z]+');
    });

    it('builds composed uuid and ulid patterns', () => {
        expect(Regex.UUID).toContain('-');
        expect(new RegExp(`^${Regex.UUID}$`).test('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
        expect(Regex.ULID).toContain('[0-7]');
    });

    it.each([
        ['1', Regex.UUID_V1],
        ['3', Regex.UUID_V3],
        ['4', Regex.UUID_V4],
        ['5', Regex.UUID_V5],
        ['6', Regex.UUID_V6],
        ['7', Regex.UUID_V7],
        ['8', Regex.UUID_V8],
    ])('limits a version %s uuid to its version and variant', (version, regex) => {
        const pattern = new RegExp(`^${regex}$`);
        const general = new RegExp(`^${Regex.UUID}$`);

        for (const variant of '89abAB07cF') {
            const value = `66a39476-b630-${version}b95-${variant}bfb-355f3d4843c5`;
            const expected = '89abAB'.includes(variant);

            expect(pattern.test(value)).toBe(expected);
            expect(general.test(value)).toBe(expected);
        }

        expect(pattern.test('66a39476-b630-2b95-8bfb-355f3d4843c5')).toBe(false);
        expect(general.test('66a39476-b630-2b95-8bfb-355f3d4843c5')).toBe(true);
    });

    it.each(['0', '9', 'a', 'F'])('rejects a uuid with the unknown version %s', (version) => {
        expect(new RegExp(`^${Regex.UUID}$`).test(`66a39476-b630-${version}b95-8bfb-355f3d4843c5`)).toBe(false);
    });

    it.each([
        ['1', 12, Regex.VLID_V1],
        ['2', 16, Regex.VLID_V2],
        ['3', 8, Regex.VLID_V3],
        ['4', 4, Regex.VLID_V4],
    ])('limits a version %s vlid to its length', (version, versionLength, regex) => {
        for (const length of [4, 8, 12, 16]) {
            const value = `04YHJMN6F5XHM${version}${'Z'.repeat(length)}`;

            expect(new RegExp(`^${regex}$`).test(value)).toBe(length === versionLength);
            expect(new RegExp(`^${Regex.VLID}$`).test(value)).toBe(length === versionLength);
        }
    });

    it('exposes the grouping tokens', () => {
        expect(Regex.START_CAPTURE_GROUP).toBe('(');
        expect(Regex.END_CAPTURE_GROUP).toBe(')');
        expect(Regex.START_OPTIONAL_CAPTURE_GROUP).toContain(Regex.PATH);
    });
});
