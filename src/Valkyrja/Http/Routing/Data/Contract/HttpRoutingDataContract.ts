/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { DynamicRouteContract } from './DynamicRouteContract.ts';
import type { RouteContract } from './RouteContract.ts';

export interface HttpRoutingDataContract {
    /**
     * Get a factory for each route, keyed by the route name.
     */
    getRoutes(): Record<string, () => RouteContract | DynamicRouteContract>;

    /**
     * Get the route name at each static path, keyed by the request method and then by the path.
     */
    getPaths(): Partial<Record<string, Record<string, string>>>;

    /**
     * Get the route name at each dynamic path, keyed by the request method and then by the path.
     */
    getDynamicPaths(): Partial<Record<string, Record<string, string>>>;

    /**
     * Get the route name for each regex, keyed by the request method and then by the regex.
     */
    getRegexes(): Partial<Record<string, Record<string, string>>>;
}

export namespace HttpRoutingDataContract {
    export function instanceOf(value: unknown): value is HttpRoutingDataContract {
        return typeof value === 'object' && value !== null && 'getDynamicPaths' in value;
    }
}
