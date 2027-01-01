/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface EventVectorListenerContract {
    /**
     * The id of the event that the listener listens for.
     */
    readonly event: string;

    /**
     * The name of the listener.
     */
    readonly name: string;

    /**
     * What the handler returns, when it returns a value.
     */
    readonly returns?: unknown;
}
