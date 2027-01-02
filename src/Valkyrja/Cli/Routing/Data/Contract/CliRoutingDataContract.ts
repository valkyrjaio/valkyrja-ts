/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { RouteContract } from './RouteContract.ts';

export interface CliRoutingDataContract {
    /**
     * Get a factory for each route, keyed by the route name.
     */
    getRoutes(): Record<string, () => RouteContract>;
}

export namespace CliRoutingDataContract {
    export function instanceOf(value: unknown): value is CliRoutingDataContract {
        return typeof value === 'object' && value !== null && 'getRoutes' in value;
    }
}
