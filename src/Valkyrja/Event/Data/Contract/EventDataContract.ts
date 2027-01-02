/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ListenerFactory } from './ListenerContract.ts';

export interface EventDataContract {
    /**
     * Get the names of the listeners for each event, keyed by the event id.
     */
    getEvents(): Record<string, string[]>;

    /**
     * Get a factory for each listener, keyed by the listener name.
     */
    getListeners(): Record<string, ListenerFactory>;
}

export namespace EventDataContract {
    export function instanceOf(value: unknown): value is EventDataContract {
        return typeof value === 'object' && value !== null && 'getEvents' in value;
    }
}
