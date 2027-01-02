/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { RouteFactory } from '../../../../../../src/Valkyrja/Http/Routing/Factory/RouteFactory.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { DynamicRouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/DynamicRouteContract.ts';
import type { RouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

describe('RouteFactory', () => {
    it.each(['/users', '/users/{id}'])('keeps the data of a route with the path %s', (path) => {
        const route = RouteVectorFixture.createRoute({
            path,
            name: 'users',
            methods: ['POST'],
            routeMatchedMiddleware: ['FirstMiddlewareFixture'],
            routeDispatchedMiddleware: ['SecondMiddlewareFixture'],
            throwableCaughtMiddleware: ['FirstMiddlewareFixture', 'SecondMiddlewareFixture'],
            sendingResponseMiddleware: ['SecondMiddlewareFixture', 'FirstMiddlewareFixture'],
            responseSentMiddleware: ['FirstMiddlewareFixture', 'FirstMiddlewareFixture'],
            requestStruct: 'QueryRequestStructFixture',
            responseStruct: 'ResponseStructFixture',
        });
        const created = RouteFactory.fromRoute(route);

        expect(created).not.toBe(route);
        expect(created).toMatchObject({ ...route });
    });

    it('gives a dynamic route no pattern', () => {
        const route = RouteVectorFixture.createRoute({ path: '/users/{id}', name: 'user', regex: '^/users$' });

        expect((RouteFactory.fromRoute(route) as DynamicRouteContract).getRegex()).toBe('');
    });

    it('keeps the parameters of another implementation of a dynamic route', () => {
        const route = RouteVectorFixture.createRoute({
            path: '/users/{id}',
            name: 'user',
            parameters: [{ name: 'id', regex: 'NUM' }],
        }) as DynamicRouteContract;
        const other = new Proxy(route, { getPrototypeOf: () => Object.prototype });

        expect(other).not.toBeInstanceOf(DynamicRoute);
        expect((RouteFactory.fromRoute(other) as DynamicRouteContract).getParameters()).toStrictEqual(
            route.getParameters(),
        );
    });

    it('calls each step through the class that it is called on', () => {
        class OtherRouteFactory extends RouteFactory {
            static override getRequestStructFromRoute(): null {
                return null;
            }

            static override getResponseStructFromRoute(): null {
                return null;
            }

            protected static override isDynamicRoute(route: RouteContract): route is DynamicRouteContract {
                return route.getPath() === '';
            }
        }

        const created = OtherRouteFactory.fromRoute(
            RouteVectorFixture.createRoute({
                path: '/users/{id}',
                name: 'user',
                parameters: [{ name: 'id', regex: 'NUM' }],
                requestStruct: 'QueryRequestStructFixture',
                responseStruct: 'ResponseStructFixture',
            }),
        );

        expect(created.hasRequestStruct()).toBe(false);
        expect(created.hasResponseStruct()).toBe(false);
        expect((created as DynamicRouteContract).getParameters()).toStrictEqual([]);
    });

    it('gives no structs to a route that has none', () => {
        const created = RouteFactory.fromRoute(RouteVectorFixture.createRoute({ path: '/users', name: 'users' }));

        expect(created.hasRequestStruct()).toBe(false);
        expect(created.hasResponseStruct()).toBe(false);
    });

    it.for(VectorLoaderFixture.provide('http.routing.factory.route-factory.from-route'))(
        'from-route: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const route = RouteFactory.fromRoute(RouteVectorFixture.createRoute(input as RouteVectorContract));

                return {
                    dynamic: route instanceof DynamicRoute,
                    path: route.getPath(),
                    name: route.getName(),
                    methods: route.getRequestMethods(),
                    parameters:
                        route instanceof DynamicRoute
                            ? RouteVectorFixture.getParameterNames(route.getParameters())
                            : [],
                };
            });
        },
    );
});
