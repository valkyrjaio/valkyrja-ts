/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ThrowableHandler } from '../../../../../../src/Valkyrja/Throwable/Handler/Abstract/ThrowableHandler.ts';
import { FixedTraceThrowableHandlerFixture } from '../../../../Fixtures/Throwable/Handler/FixedTraceThrowableHandlerFixture.ts';

describe('ThrowableHandler', () => {
    it('builds a trace code from an error with a stack', () => {
        const code = ThrowableHandler.getTraceCode(new Error('boom'));

        expect(code).toMatch(/^[0-9a-f]{32}$/);
    });

    it('builds a trace code from an error without a stack', () => {
        const error = new Error('boom');
        Object.defineProperty(error, 'stack', { value: undefined });

        const code = ThrowableHandler.getTraceCode(error);

        expect(code).toMatch(/^[0-9a-f]{32}$/);
    });

    it.each([
        ['another message', 'Order 4821 failed', 'Order 9137 failed'],
        ['an empty message', 'Failure', ''],
        ['a message with a line break', 'Failure', 'Order failed\nCard expired'],
        ['a message that ends with a line break', 'Failure', 'Failure\n'],
        ['a message with the text of a frame', 'Failure', 'Order failed\n    at step (order.ts:3:1)'],
    ])('gives two errors of one type from one place the same code: %s', (_case, first, second) => {
        const [one, two] = [first, second].map((message) => ThrowableHandler.getTraceCode(new Error(message)));

        expect(one).toBe(two);
    });

    it('keeps the code of an error when its message changes after the throw', () => {
        const error = new Error('Failure');
        const code = ThrowableHandler.getTraceCode(error);

        error.message = 'Another failure';

        expect(ThrowableHandler.getTraceCode(error)).toBe(code);
    });

    it('leaves the message out of the code of an error without a frame', () => {
        const codes = ['Failed order 4821', 'Failed order 9137'].map((message) => {
            const error = new Error(message);
            error.stack = `Error: ${message}`;

            return ThrowableHandler.getTraceCode(error);
        });

        expect(codes[0]).toBe(codes[1]);
    });

    it('gives two errors of one type from two places a different code', () => {
        const one = new Error('Failure');
        const two = new Error('Failure');

        expect(ThrowableHandler.getTraceCode(one)).not.toBe(ThrowableHandler.getTraceCode(two));
    });

    it('gives two types from one place a different code', () => {
        const [one, two] = [Error, TypeError].map((type) => ThrowableHandler.getTraceCode(new type('Failure')));

        expect(one).not.toBe(two);
    });

    it('uses the trace of a subclass', () => {
        const one = new Error('Failure');
        const two = new Error('Failure');

        expect(FixedTraceThrowableHandlerFixture.getTraceCode(one)).toBe(
            FixedTraceThrowableHandlerFixture.getTraceCode(two),
        );
    });
});
