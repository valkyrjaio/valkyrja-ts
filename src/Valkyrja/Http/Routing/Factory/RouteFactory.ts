/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { DynamicRoute } from '../Data/DynamicRoute.ts';
import { Route } from '../Data/Route.ts';

import type { RequestStructContract } from '../../Struct/Request/Contract/RequestStructContract.ts';
import type { ResponseStructContract } from '../../Struct/Response/Contract/ResponseStructContract.ts';
import type { DynamicRouteContract } from '../Data/Contract/DynamicRouteContract.ts';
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
            this.getRequestStructFromRoute(route),
            this.getResponseStructFromRoute(route),
        ] as const;

        if (!route.getPath().includes('{')) {
            return new Route(route.getPath(), route.getName(), ...shared);
        }

        const parameters = this.isDynamicRoute(route) ? route.getParameters() : [];

        // An empty pattern makes the processor build the pattern of the path
        return new DynamicRoute(route.getPath(), route.getName(), '', parameters, ...shared);
    }

    /**
     * Get the request struct of a route, or null when the route has none.
     */
    static getRequestStructFromRoute(route: RouteContract): RequestStructContract | null {
        return route.hasRequestStruct() ? route.getRequestStruct() : null;
    }

    /**
     * Get the response struct of a route, or null when the route has none.
     */
    static getResponseStructFromRoute(route: RouteContract): ResponseStructContract | null {
        return route.hasResponseStruct() ? route.getResponseStruct() : null;
    }

    /**
     * Determine whether a route is dynamic.
     */
    protected static isDynamicRoute(route: RouteContract): route is DynamicRouteContract {
        return 'getParameters' in route;
    }
}
