/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { RouteDispatchedHandler } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteDispatchedHandler.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { MiddlewareVectorFixture } from '../../../../../Fixtures/Http/Middleware/Vector/MiddlewareVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { RouteContract } from '../../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';

const request = {} as ServerRequestContract;
const route = {} as RouteContract;

class Mw {
    routeDispatched = vi.fn(() => new Response());
}

describe('RouteDispatchedHandler', () => {
    it('passes the response through when there is no middleware', () => {
        const response = new Response();

        expect(new RouteDispatchedHandler(new Container()).routeDispatched(request, response, route)).toBe(response);
    });

    it('delegates to the next middleware', () => {
        const container = new Container();
        container.setSingleton(Mw.name, new Mw());

        const other = new Response();
        const middleware = new Mw();
        middleware.routeDispatched.mockReturnValue(other);
        container.setSingleton(Mw.name, middleware);

        expect(new RouteDispatchedHandler(container, Mw).routeDispatched(request, new Response(), route)).toBe(other);
    });

    it.for(VectorLoaderFixture.provide('http.routing.middleware.handler.route-dispatched-handler.route-dispatched'))(
        'route-dispatched: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const response = new Response();
                const { ran, result } = MiddlewareVectorFixture.run(input, RouteDispatchedHandler, (handler) =>
                    handler.routeDispatched(request, response, route),
                );

                return { ran, shortCircuited: result !== response && result instanceof Response };
            });
        },
    );
});
