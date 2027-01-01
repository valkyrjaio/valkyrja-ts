/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Input } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Output } from '../../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { LogThrowableCaughtMiddleware } from '../../../../../../../src/Valkyrja/Cli/Server/Middleware/ThrowableCaught/LogThrowableCaughtMiddleware.ts';

import type { ThrowableCaughtHandlerContract } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { LoggerContract } from '../../../../../../../src/Valkyrja/Log/Logger/Contract/LoggerContract.ts';

describe('LogThrowableCaughtMiddleware', () => {
    it.each([
        ['an error', new Error('boom'), 'boom'],
        ['a value that is not an error', 'oops', 'oops'],
    ])('logs %s with the name of the command, then continues the chain', (_kind, throwable, message) => {
        const logger = { throwable: vi.fn() };
        const input = new Input('cli', 'build');
        const output = new Output();
        const handled = new Output();
        const handler = { throwableCaught: vi.fn(() => handled) };

        const result = new LogThrowableCaughtMiddleware(logger as unknown as LoggerContract).throwableCaught(
            input,
            output,
            throwable,
            handler as unknown as ThrowableCaughtHandlerContract,
        );

        expect(logger.throwable).toHaveBeenCalledExactlyOnceWith(new Error(message), 'Cli Server Error\nUrl: build');
        expect(handler.throwableCaught).toHaveBeenCalledExactlyOnceWith(input, output, throwable);
        expect(result).toBe(handled);
    });
});
