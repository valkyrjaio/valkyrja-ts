/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ErrorMessage } from '../../../../../../src/Valkyrja/Validation/Constant/ErrorMessage.ts';
import { IsNumeric } from '../../../../../../src/Valkyrja/Validation/Rule/Is/IsNumeric.ts';
import { ValidationRuleFailureException } from '../../../../../../src/Valkyrja/Validation/Throwable/Exception/ValidationRuleFailureException.ts';

describe('IsNumeric', () => {
    it.each([42, 0, -1.5, Infinity])('is valid for the number %s', (subject) => {
        expect(new IsNumeric(subject, ErrorMessage.IS_NUMERIC).isValid()).toBe(true);
    });

    it.each([
        '123',
        '0',
        '1.5',
        '-1',
        '+1',
        '.5',
        '5.',
        '1e5',
        '1E-5',
        '1e999',
        '1e+5',
        ' 1',
        '1 ',
        '\t1\n',
        '\r\v\f1',
        '1\t\r\v\f',
        '1.5e3',
        '.5e3',
    ])('is valid for the decimal text %j', (subject) => {
        expect(new IsNumeric(subject, ErrorMessage.IS_NUMERIC).isValid()).toBe(true);
    });

    it.each([
        '',
        ' ',
        '\t\n',
        'abc',
        '12abc',
        '0x1A',
        '0b11',
        '0o7',
        'Infinity',
        'NaN',
        '.',
        '-',
        '1e',
        '--1',
        '1 2',
        '1,000',
        '1.2.3',
        '1e5.5',
        '- 1',
        '1\u00a0',
        '\ufeff1',
    ])('is invalid for the text %j', (subject) => {
        expect(new IsNumeric(subject, ErrorMessage.IS_NUMERIC).isValid()).toBe(false);
    });

    it.each([NaN, null, undefined, true, [1], { value: 1 }])('is invalid for the value %j', (subject) => {
        expect(new IsNumeric(subject, ErrorMessage.IS_NUMERIC).isValid()).toBe(false);
    });

    it('validate throws for a non-numeric value', () => {
        expect(() => {
            new IsNumeric('abc', ErrorMessage.IS_NUMERIC).validate();
        }).toThrow(ValidationRuleFailureException);
    });
});
