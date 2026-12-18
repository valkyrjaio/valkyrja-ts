/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import {
    StatusCode,
    statusCodeAsPhrase,
    statusCodeIsClientError,
    statusCodeIsError,
    statusCodeIsServerError,
    statusCodeIsRedirect,
} from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { StatusText } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusText.ts';

describe('StatusCode', () => {
    it('exposes well-known status code values', () => {
        expect(StatusCode.OK).toBe(200);
        expect(StatusCode.NOT_FOUND).toBe(404);
        expect(StatusCode.INTERNAL_SERVER_ERROR).toBe(500);
    });

    it('classifies redirect status codes', () => {
        expect(statusCodeIsRedirect(StatusCode.MOVED_PERMANENTLY)).toBe(true);
        expect(statusCodeIsRedirect(StatusCode.OK)).toBe(false);
    });

    it('classifies error status codes', () => {
        expect(statusCodeIsError(StatusCode.INTERNAL_SERVER_ERROR)).toBe(true);
        expect(statusCodeIsError(StatusCode.NOT_FOUND)).toBe(true);
        expect(statusCodeIsError(StatusCode.OK)).toBe(false);
    });

    // RFC 9110 section 15: 4xx is a client error, and 5xx is a server error.
    it.each(Object.values(StatusCode).filter((value): value is StatusCode => typeof value === 'number'))(
        'puts status %i in the error class of its range',
        (code) => {
            const value: number = code;

            expect(statusCodeIsClientError(code)).toBe(value >= 400 && value <= 499);
            expect(statusCodeIsServerError(code)).toBe(value >= 500 && value <= 599);
            expect(statusCodeIsError(code)).toBe(value >= 400 && value <= 599);
        },
    );

    it('classifies the error class boundaries', () => {
        expect(statusCodeIsClientError(StatusCode.PERMANENT_REDIRECT)).toBe(false);
        expect(statusCodeIsClientError(StatusCode.BAD_REQUEST)).toBe(true);
        expect(statusCodeIsServerError(StatusCode.BAD_REQUEST)).toBe(false);
        expect(statusCodeIsServerError(StatusCode.INTERNAL_SERVER_ERROR)).toBe(true);
        expect(statusCodeIsClientError(StatusCode.INTERNAL_SERVER_ERROR)).toBe(false);
    });

    it('maps a status code to its phrase', () => {
        expect(statusCodeAsPhrase(StatusCode.OK)).toBe(StatusText.OK);
        expect(statusCodeAsPhrase(StatusCode.NOT_FOUND)).toBe(StatusText.NOT_FOUND);
    });
});
