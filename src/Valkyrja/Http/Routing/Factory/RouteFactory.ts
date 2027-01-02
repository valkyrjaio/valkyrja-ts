/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { DynamicRoute } from '../Data/DynamicRoute.ts';
import { Route } from '../Data/Route.ts';

import type { RouteContract } from '../Data/Contract/RouteContract.ts';

export abstract class RouteFactory {
    /**
     * Create a dynamic route when the path has a parameter, and a static route when it has none.
     */
    static fromRoute(route: RouteContract): RouteContract {
        const shared = [
            route.getHandler(),
            route.getRequestMethods(),
            route.getRouteMatchedMiddleware(),
            route.getRouteDispatchedMiddleware(),
            route.getThrowableCaughtMiddleware(),
            route.getSendingResponseMiddleware(),
            route.getResponseSentMiddleware(),
            route.hasRequestStruct() ? route.getRequestStruct() : null,
            route.hasResponseStruct() ? route.getResponseStruct() : null,
        ] as const;

        if (!route.getPath().includes('{')) {
            return new Route(route.getPath(), route.getName(), ...shared);
        }

        const parameters = route instanceof DynamicRoute ? route.getParameters() : [];

        // An empty pattern makes the processor build the pattern of the path
        return new DynamicRoute(route.getPath(), route.getName(), '', parameters, ...shared);
    }
}
