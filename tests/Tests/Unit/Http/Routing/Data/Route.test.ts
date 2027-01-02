/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { HttpRoutingNoRequestStructException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingNoRequestStructException.ts';
import { HttpRoutingNoResponseStructException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingNoResponseStructException.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestStructContract } from '../../../../../../src/Valkyrja/Http/Struct/Request/Contract/RequestStructContract.ts';
import type { ResponseStructContract } from '../../../../../../src/Valkyrja/Http/Struct/Response/Contract/ResponseStructContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

const handler = (): ResponseContract => ({}) as unknown as ResponseContract;

// The route only stores and hands back the middleware class reference — it never instantiates it —
// so one stand-in serves every middleware group. Declaring the construct signature as returning
// `never` makes it assignable to all five contracts without five separate stubs.
const Middleware = class {} as unknown as new (...args: unknown[]) => never;

describe('Route', () => {
    it('exposes its path, name, and handler immutably', () => {
        const route = new Route('/users', 'users.index', handler);

        expect(route.getPath()).toBe('/users');
        expect(route.getName()).toBe('users.index');
        expect(route.getHandler()).toBe(handler);

        expect(route.withPath('posts/').getPath()).toBe('/posts');
        expect(route.withAddedPath('comments').getPath()).toBe('/users/comments');
        expect(route.withName('users.list').getName()).toBe('users.list');
        expect(route.withAddedName('.json').getName()).toBe('users.index.json');

        const other = (): ResponseContract => ({}) as unknown as ResponseContract;
        expect(route.withHandler(other).getHandler()).toBe(other);
    });

    it('normalizes an empty path to root', () => {
        expect(new Route('/users', 'n', handler).withPath('///').getPath()).toBe('/');
    });

    it('manages request methods, with defaults and de-duplication', () => {
        const route = new Route('/users', 'n', handler);

        expect(route.getRequestMethods()).toStrictEqual([RequestMethod.HEAD, RequestMethod.GET]);
        expect(route.hasRequestMethod(RequestMethod.GET)).toBe(true);
        expect(route.hasRequestMethod(RequestMethod.POST)).toBe(false);
        expect(route.withRequestMethods(RequestMethod.POST).getRequestMethods()).toStrictEqual([RequestMethod.POST]);
        expect(route.withAddedRequestMethods(RequestMethod.GET, RequestMethod.POST).getRequestMethods()).toStrictEqual([
            RequestMethod.HEAD,
            RequestMethod.GET,
            RequestMethod.POST,
        ]);
    });

    it('manages each middleware group immutably', () => {
        const route = new Route('/users', 'n', handler);

        expect(route.withRouteMatchedMiddleware(Middleware).getRouteMatchedMiddleware()).toStrictEqual([Middleware]);
        expect(
            route
                .withRouteMatchedMiddleware(Middleware)
                .withAddedRouteMatchedMiddleware(Middleware)
                .getRouteMatchedMiddleware(),
        ).toHaveLength(2);

        expect(route.withRouteDispatchedMiddleware(Middleware).getRouteDispatchedMiddleware()).toStrictEqual([
            Middleware,
        ]);
        expect(
            route
                .withRouteDispatchedMiddleware(Middleware)
                .withAddedRouteDispatchedMiddleware(Middleware)
                .getRouteDispatchedMiddleware(),
        ).toHaveLength(2);

        expect(route.withThrowableCaughtMiddleware(Middleware).getThrowableCaughtMiddleware()).toStrictEqual([
            Middleware,
        ]);
        expect(
            route
                .withThrowableCaughtMiddleware(Middleware)
                .withAddedThrowableCaughtMiddleware(Middleware)
                .getThrowableCaughtMiddleware(),
        ).toHaveLength(2);

        expect(route.withSendingResponseMiddleware(Middleware).getSendingResponseMiddleware()).toStrictEqual([
            Middleware,
        ]);
        expect(
            route
                .withSendingResponseMiddleware(Middleware)
                .withAddedSendingResponseMiddleware(Middleware)
                .getSendingResponseMiddleware(),
        ).toHaveLength(2);

        expect(route.withResponseSentMiddleware(Middleware).getResponseSentMiddleware()).toStrictEqual([Middleware]);
        expect(
            route
                .withResponseSentMiddleware(Middleware)
                .withAddedResponseSentMiddleware(Middleware)
                .getResponseSentMiddleware(),
        ).toHaveLength(2);
    });

    it('manages the request and response structs, throwing when absent', () => {
        const route = new Route('/users', 'n', handler);
        const requestStruct = {} as RequestStructContract;
        const responseStruct = {} as ResponseStructContract;

        expect(route.hasRequestStruct()).toBe(false);
        expect(() => route.getRequestStruct()).toThrow(HttpRoutingNoRequestStructException);
        expect(route.withRequestStruct(requestStruct).hasRequestStruct()).toBe(true);
        expect(route.withRequestStruct(requestStruct).getRequestStruct()).toBe(requestStruct);

        expect(route.hasResponseStruct()).toBe(false);
        expect(() => route.getResponseStruct()).toThrow(HttpRoutingNoResponseStructException);
        expect(route.withResponseStruct(responseStruct).getResponseStruct()).toBe(responseStruct);
    });

    it('removes repeated outer slashes from the path', () => {
        expect(new Route('/', 'n', handler).withPath('//users//').getPath()).toBe('/users');
    });

    it.for(VectorLoaderFixture.provide('http.routing.data.route.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const route = RouteVectorFixture.createRoute(input as RouteVectorContract);

                return {
                    path: route.getPath(),
                    name: route.getName(),
                    methods: route.getRequestMethods(),
                    routeMatchedMiddleware: RouteVectorFixture.getMiddlewareIds(route.getRouteMatchedMiddleware()),
                    routeDispatchedMiddleware: RouteVectorFixture.getMiddlewareIds(
                        route.getRouteDispatchedMiddleware(),
                    ),
                    throwableCaughtMiddleware: RouteVectorFixture.getMiddlewareIds(
                        route.getThrowableCaughtMiddleware(),
                    ),
                    sendingResponseMiddleware: RouteVectorFixture.getMiddlewareIds(
                        route.getSendingResponseMiddleware(),
                    ),
                    responseSentMiddleware: RouteVectorFixture.getMiddlewareIds(route.getResponseSentMiddleware()),
                    hasRequestStruct: route.hasRequestStruct(),
                    hasResponseStruct: route.hasResponseStruct(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.get-request-struct'))(
        'get-request-struct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route } = input as { route: RouteVectorContract };

                return RouteVectorFixture.createRoute(route).getRequestStruct().constructor.name;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.get-response-struct'))(
        'get-response-struct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route } = input as { route: RouteVectorContract };

                return RouteVectorFixture.createRoute(route).getResponseStruct().constructor.name;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.has-request-method'))(
        'has-request-method: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, method } = input as { route: RouteVectorContract; method: RequestMethod };

                return RouteVectorFixture.createRoute(route).hasRequestMethod(method);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-name'))(
        'with-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, name } = input as { route: RouteVectorContract; name: string };

                return RouteVectorFixture.createRoute(route).withName(name).getName();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-name'))(
        'with-added-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, name } = input as { route: RouteVectorContract; name: string };

                return RouteVectorFixture.createRoute(route).withAddedName(name).getName();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-path'))(
        'with-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, path } = input as { route: RouteVectorContract; path: string };

                return RouteVectorFixture.createRoute(route).withPath(path).getPath();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-path'))(
        'with-added-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, path } = input as { route: RouteVectorContract; path: string };

                return RouteVectorFixture.createRoute(route).withAddedPath(path).getPath();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-request-methods'))(
        'with-request-methods: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, methods } = input as { route: RouteVectorContract; methods: string[] };

                return RouteVectorFixture.createRoute(route)
                    .withRequestMethods(...RouteVectorFixture.getRequestMethods(methods))
                    .getRequestMethods();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-request-methods'))(
        'with-added-request-methods: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, methods } = input as { route: RouteVectorContract; methods: string[] };

                return RouteVectorFixture.createRoute(route)
                    .withAddedRequestMethods(...RouteVectorFixture.getRequestMethods(methods))
                    .getRequestMethods();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-route-matched-middleware'))(
        'with-route-matched-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withRouteMatchedMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getRouteMatchedMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-route-matched-middleware'))(
        'with-added-route-matched-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withAddedRouteMatchedMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getRouteMatchedMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-route-dispatched-middleware'))(
        'with-route-dispatched-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withRouteDispatchedMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getRouteDispatchedMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-route-dispatched-middleware'))(
        'with-added-route-dispatched-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withAddedRouteDispatchedMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getRouteDispatchedMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-throwable-caught-middleware'))(
        'with-throwable-caught-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withThrowableCaughtMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getThrowableCaughtMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-throwable-caught-middleware'))(
        'with-added-throwable-caught-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withAddedThrowableCaughtMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getThrowableCaughtMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-sending-response-middleware'))(
        'with-sending-response-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withSendingResponseMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getSendingResponseMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-sending-response-middleware'))(
        'with-added-sending-response-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withAddedSendingResponseMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getSendingResponseMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-response-sent-middleware'))(
        'with-response-sent-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withResponseSentMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getResponseSentMiddleware(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.route.with-added-response-sent-middleware'))(
        'with-added-response-sent-middleware: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, middleware } = input as { route: RouteVectorContract; middleware: string[] };

                return RouteVectorFixture.getMiddlewareIds(
                    RouteVectorFixture.createRoute(route)
                        .withAddedResponseSentMiddleware(...RouteVectorFixture.getMiddleware(middleware))
                        .getResponseSentMiddleware(),
                );
            });
        },
    );
});
