/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ExitCode } from '../../../../../../../src/Valkyrja/Cli/Interaction/Enum/ExitCode.ts';
import { Input } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Output } from '../../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { OutputThrowableCaughtMiddleware } from '../../../../../../../src/Valkyrja/Cli/Server/Middleware/ThrowableCaught/OutputThrowableCaughtMiddleware.ts';

import type { InputContract } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { OutputContract } from '../../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';

const handler = {
    throwableCaught: (_input: InputContract, output: OutputContract): OutputContract => output,
} as unknown as ThrowableCaughtHandlerContract;

function errorWithStack(stack: string | undefined): Error {
    const error = new Error('boom');
    Object.defineProperty(error, 'stack', { value: stack });

    return error;
}

describe('OutputThrowableCaughtMiddleware', () => {
    it('renders an error output for an Error', () => {
        const result = new OutputThrowableCaughtMiddleware().throwableCaught(
            new Input('cli', 'build'),
            new Output(),
            new Error('boom'),
            handler,
        );

        expect(result.getExitCode()).toBe(ExitCode.ERROR);
    });

    it('renders an error output for a non-Error', () => {
        const result = new OutputThrowableCaughtMiddleware().throwableCaught(
            new Input('cli', 'build'),
            new Output(),
            'oops',
            handler,
        );

        expect(result.getExitCode()).toBe(ExitCode.ERROR);
    });

    it.each(['first\nsecond', 'first\n    at child (child.ts:9:9)'])(
        'reports the line of the throw for a message with several lines',
        (message) => {
            const error = new Error(message);
            error.stack = `Error: ${message}\n    at run (app.ts:1:2)\n    at main (app.ts:3:4)`;

            const text = new OutputThrowableCaughtMiddleware()
                .throwableCaught(new Input('cli', 'build'), new Output(), error, handler)
                .getMessages()
                .map((part) => part.getText())
                .join('');

            expect(text).toContain('\n\nLine: at run (app.ts:1:2)\n\nTrace:\n');
        },
    );

    it.each([
        [
            'an Error',
            errorWithStack('Error: boom\n    at run (app.ts:1:2)\n    at main (app.ts:3:4)'),
            'boom',
            'at run (app.ts:1:2)',
            'Error: boom\n    at run (app.ts:1:2)\n    at main (app.ts:3:4)',
        ],
        ['an Error whose stack has no line', errorWithStack('Error: boom'), 'boom', '', 'Error: boom'],
        ['an Error without a stack', errorWithStack(undefined), 'boom', '', ''],
        ['a value that is not an Error', 'oops', 'oops', '', ''],
    ])('reports the command, the message, the line and the trace of %s', (_kind, throwable, message, line, trace) => {
        const text = new OutputThrowableCaughtMiddleware()
            .throwableCaught(new Input('cli', 'build'), new Output(), throwable, handler)
            .getMessages()
            .map((part) => part.getText())
            .join('');

        expect(text).toContain('Cli Server Error:');
        expect(text.slice(text.indexOf('Command:'))).toBe(
            `Command: build\n\nMessage: ${message}\n\nLine: ${line}\n\nTrace:\n${trace}\n`,
        );
    });
});
