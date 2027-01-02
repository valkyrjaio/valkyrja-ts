/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { Regex } from '../../../../../../src/Valkyrja/Http/Routing/Constant/Regex.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { Matcher } from '../../../../../../src/Valkyrja/Http/Routing/Matcher/Matcher.ts';
import { Processor } from '../../../../../../src/Valkyrja/Http/Routing/Processor/Processor.ts';
import { RouteMatchedHandler } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { Router } from '../../../../../../src/Valkyrja/Http/Routing/Dispatcher/Router.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { RouterFixture } from '../../../../Fixtures/Http/Routing/Dispatcher/RouterFixture.ts';
import { TypeFixture } from '../../../../Fixtures/Type/TypeFixture.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';
import { ServerRequest } from '../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { RouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

function request(path: string, method: RequestMethod): ServerRequestContract {
    return {
        getUri: () => ({ getPath: () => path }),
        getMethod: () => method,
    } as unknown as ServerRequestContract;
}

function routerWith(...routes: RouteContract[]): { router: Router; container: Container } {
    const collection = new RouteCollection();
    for (const route of routes) {
        collection.add(route);
    }
    const container = new Container();

    return { router: new Router(container, new Matcher(collection, new Container())), container };
}

describe('Router', () => {
    it('registers the route for its middleware, and then the route that the middleware gives', () => {
        const container = new Container();
        const getRoute = (): RouteContract => container.getSingleton<RouteContract>(HttpRoutingServiceId.RouteContract);
        const handled: RouteContract[] = [];
        const other = new Route('/other', 'other', () => {
            handled.push(getRoute());

            return new Response();
        });
        const matched = new Route('/matched', 'matched', () => new Response());
        const routeMatchedHandler = new RouteMatchedHandler(container);

        vi.spyOn(routeMatchedHandler, 'routeMatched').mockImplementation(() => {
            handled.push(getRoute());

            return other;
        });

        new Router(container, undefined, undefined, undefined, routeMatchedHandler).dispatchRoute(
            request('/matched', RequestMethod.GET),
            matched,
        );

        expect(handled.map((route) => route.getName())).toStrictEqual(['matched', 'other']);
    });

    it('dispatches a matching route through its handler', () => {
        const response = new Response();
        const handler = vi.fn((): ResponseContract => response);
        const { router } = routerWith(new Route('/users', 'users.index', handler, [RequestMethod.GET]));

        expect(router.dispatch(request('/users', RequestMethod.GET))).toBe(response);
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it.each(['/%', '/%zz', '/%FF'])('returns a 404 for the malformed escape in %s', (path) => {
        const { router } = routerWith();

        expect(router.dispatch(request(path, RequestMethod.GET)).getStatusCode()).toBe(StatusCode.NOT_FOUND);
    });

    it('matches the decoded path', () => {
        const response = new Response();
        const { router } = routerWith(
            new Route('/caf\u00e9', 'cafe', (): ResponseContract => response, [RequestMethod.GET]),
        );

        expect(router.dispatch(request('/caf%C3%A9', RequestMethod.GET))).toBe(response);
    });

    it('returns a 404 when no route matches', () => {
        const { router } = routerWith();

        const response = router.dispatch(request('/missing', RequestMethod.GET));

        expect(response.getStatusCode()).toBe(StatusCode.NOT_FOUND);
        expect(response.getHeaders().has(HeaderName.ALLOW)).toBe(false);
    });

    it('returns a 405 when the path matches only another method', () => {
        const handler = (): ResponseContract => new Response();
        const { router } = routerWith(new Route('/users', 'users.store', handler, [RequestMethod.POST]));

        const response = router.dispatch(request('/users', RequestMethod.GET));

        expect(response.getStatusCode()).toBe(StatusCode.METHOD_NOT_ALLOWED);
        expect(response.getHeaders().getHeaderLine(HeaderName.ALLOW)).toBe('POST');
    });

    it('lists every method the path matches in the Allow header of a 405', () => {
        const handler = (): ResponseContract => new Response();
        const { router } = routerWith(
            new Route('/users/5', 'static', handler, [RequestMethod.PATCH]),
            new Processor().route(
                new DynamicRoute('/users/{id}', 'dynamic', '', [new Parameter('id', Regex.NUM)], handler, [
                    RequestMethod.DELETE,
                    RequestMethod.GET,
                ]),
            ),
        );

        const response = router.dispatch(request('/users/5', RequestMethod.POST));

        expect(response.getStatusCode()).toBe(StatusCode.METHOD_NOT_ALLOWED);
        expect(response.getHeaders().getHeaderLine(HeaderName.ALLOW)).toBe('GET, DELETE, PATCH');
    });

    it.each([RequestMethod.GET, RequestMethod.POST])(
        'returns a 404 for the literal path of a dynamic route on %s',
        (method) => {
            const handler = vi.fn((): ResponseContract => new Response());
            const { router } = routerWith(
                new Processor().route(
                    new DynamicRoute('/users/{id}', 'users.show', '', [new Parameter('id', Regex.NUM)], handler, [
                        RequestMethod.GET,
                    ]),
                ),
            );

            const response = router.dispatch(request('/users/{id}', method));

            expect(response.getStatusCode()).toBe(StatusCode.NOT_FOUND);
            expect(handler).not.toHaveBeenCalled();
        },
    );

    it('returns early when route-matched middleware produces a response', () => {
        const earlyResponse = new Response();
        const routeMatchedHandler = {
            add: (): void => {},
            routeMatched: (): ResponseContract => earlyResponse,
        };
        const handler = vi.fn((): ResponseContract => new Response());

        const collection = new RouteCollection();
        collection.add(new Route('/x', 'x', handler, [RequestMethod.GET]));
        const router = new Router(
            new Container(),
            new Matcher(collection, new Container()),
            undefined,
            undefined,
            routeMatchedHandler,
        );

        expect(router.dispatch(request('/x', RequestMethod.GET))).toBe(earlyResponse);
        expect(handler).not.toHaveBeenCalled();
    });

    it('adds the middleware of the route to each stage before the first stage runs', () => {
        class Matched {}
        class Dispatched {}
        class Caught {}
        class Sending {}
        class Sent {}
        class Shared {}

        const calls: unknown[][] = [];
        const stage = (name: string): { add: (...middleware: unknown[]) => void } => ({
            add: (...middleware) => {
                calls.push([name, ...middleware]);
            },
        });
        const route = new Route('/x', 'x', () => new Response(), [RequestMethod.GET])
            .withRouteMatchedMiddleware(Matched as never, Shared as never, Matched as never)
            .withRouteDispatchedMiddleware(Dispatched as never, Shared as never, Dispatched as never)
            .withThrowableCaughtMiddleware(Caught as never, Shared as never, Caught as never)
            .withSendingResponseMiddleware(Sending as never, Shared as never, Sending as never)
            .withResponseSentMiddleware(Sent as never, Shared as never, Sent as never);
        const router = new Router(
            new Container(),
            undefined,
            undefined,
            stage('throwable caught') as never,
            {
                ...stage('route matched'),
                routeMatched: (_request: ServerRequestContract, matched: RouteContract): RouteContract => {
                    calls.push(['the first stage runs']);

                    return matched;
                },
            },
            undefined,
            {
                ...stage('route dispatched'),
                routeDispatched: (_request: ServerRequestContract, response: ResponseContract): ResponseContract =>
                    response,
            },
            stage('sending response') as never,
            stage('response sent') as never,
        );

        router.dispatchRoute(request('/x', RequestMethod.GET), route);

        expect(calls.pop()).toStrictEqual(['the first stage runs']);
        expect(calls).toHaveLength(5);
        // The order between the stages has no effect, because each one has its own handler.
        expect(new Map(calls.map(([name, ...middleware]) => [name, middleware]))).toStrictEqual(
            new Map<unknown, unknown[]>([
                ['route matched', [Matched, Shared, Matched]],
                ['route dispatched', [Dispatched, Shared, Dispatched]],
                ['throwable caught', [Caught, Shared, Caught]],
                ['sending response', [Sending, Shared, Sending]],
                ['response sent', [Sent, Shared, Sent]],
            ]),
        );
    });

    it('builds its default matcher with its own container', () => {
        const container = new Container();
        // The bind is the assertion. toStrictEqual compares structure, so the bound entries are the
        // only thing that would distinguish the router's own container from a fresh one.
        container.bind(TypeFixture.ID, TypeFixture.make);

        expect(new RouterFixture(container).getMatcher()).toStrictEqual(new Matcher(new RouteCollection(), container));
    });

    it.for(VectorLoaderFixture.provide('http.routing.dispatcher.router.dispatch'))(
        'dispatch: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, method, path } = input as {
                    routes: RouteVectorContract[];
                    method: RequestMethod;
                    path: string;
                };
                const container = RouteVectorFixture.createContainer();
                const router = new Router(
                    container,
                    new Matcher(RouteVectorFixture.createCollection(routes), container),
                );
                const response = router.dispatch(new ServerRequest(UriFactory.fromString(path), method));

                return {
                    status: response.getStatusCode(),
                    route: container.has(HttpRoutingServiceId.RouteContract)
                        ? container.getSingleton<RouteContract>(HttpRoutingServiceId.RouteContract).getName()
                        : null,
                    hasAllowHeader: response.getHeaders().has(HeaderName.ALLOW),
                };
            });
        },
    );
});
