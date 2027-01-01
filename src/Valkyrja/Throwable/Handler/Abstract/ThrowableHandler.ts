/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { createHash } from 'node:crypto';

import { type ThrowableHandlerContract } from '../Contract/ThrowableHandlerContract.ts';

export abstract class ThrowableHandler implements ThrowableHandlerContract {
    static getTraceCode(error: Error): string {
        return createHash('md5')
            .update(error.constructor.name + ThrowableHandler.getTrace(error))
            .digest('hex');
    }

    /**
     * Get the trace of an error, without the message.
     */
    protected static getTrace(error: Error): string {
        const stack = error.stack ?? '';
        const messageStart = stack.indexOf(': ') + 2;
        const startsWithMessage = error.message !== '' && stack.startsWith(error.message, messageStart);
        // The message can hold the text of a frame, so the search starts after the message
        const firstFrame = stack.indexOf('\n    at ', startsWithMessage ? messageStart + error.message.length : 0);

        return firstFrame === -1 ? '' : stack.slice(firstFrame);
    }

    abstract enable(options?: { displayErrors?: boolean }): void;
}
