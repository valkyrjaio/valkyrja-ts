/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { RouteMatchedHandler } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { MiddlewareVectorFixture } from '../../../../../Fixtures/Http/Middleware/Vector/MiddlewareVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { RouteContract } from '../../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';

const request = {} as ServerRequestContract;
const route = {} as RouteContract;

class Mw {
    routeMatched = vi.fn(() => new Response());
}

describe('RouteMatchedHandler', () => {
    it('passes the route through when there is no middleware', () => {
        expect(new RouteMatchedHandler(new Container()).routeMatched(request, route)).toBe(route);
    });

    it('delegates to the next middleware', () => {
        const container = new Container();
        container.setSingleton(Mw.name, new Mw());

        expect(new RouteMatchedHandler(container, Mw).routeMatched(request, route)).toBeInstanceOf(Response);
    });

    it.for(VectorLoaderFixture.provide('http.routing.middleware.handler.route-matched-handler.route-matched'))(
        'route-matched: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { ran, result } = MiddlewareVectorFixture.run(input, RouteMatchedHandler, (handler) =>
                    handler.routeMatched(request, route),
                );

                return { ran, shortCircuited: result !== route && result instanceof Response };
            });
        },
    );
});
