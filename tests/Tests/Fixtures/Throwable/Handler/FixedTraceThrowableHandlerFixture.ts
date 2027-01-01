/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ThrowableHandler } from '../../../../../src/Valkyrja/Throwable/Handler/Abstract/ThrowableHandler.ts';

/**
 * A throwable handler that gives every error the same trace.
 */
export class FixedTraceThrowableHandlerFixture extends ThrowableHandler {
    protected static override getTrace(): string {
        return 'trace';
    }

    override enable(): void {
        // Only the trace matters here
    }
}
