/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { RequestReceivedHandler } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/RequestReceivedHandler.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { MiddlewareVectorFixture } from '../../../../Fixtures/Http/Middleware/Vector/MiddlewareVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';

const request = {} as ServerRequestContract;

class Mw {
    requestReceived = vi.fn(() => new Response());
}

describe('RequestReceivedHandler', () => {
    it('passes the request through when there is no middleware', () => {
        expect(new RequestReceivedHandler(new Container()).requestReceived(request)).toBe(request);
    });

    it('delegates to the next middleware resolved from the container', () => {
        const container = new Container();
        const middleware = new Mw();
        container.setSingleton(Mw.name, middleware);

        expect(new RequestReceivedHandler(container, Mw).requestReceived(request)).toBeInstanceOf(Response);
        expect(middleware.requestReceived).toHaveBeenCalledTimes(1);
    });

    it('appends middleware to the chain via add', () => {
        const container = new Container();
        const middleware = new Mw();
        container.setSingleton(Mw.name, middleware);

        const handler = new RequestReceivedHandler(container);
        handler.add(Mw);

        expect(handler.requestReceived(request)).toBeInstanceOf(Response);
    });

    it('runs the chain in order, and a middleware that it holds twice runs twice', () => {
        const ran: string[] = [];

        class First {
            requestReceived(
                received: ServerRequestContract,
                next: RequestReceivedHandlerContract,
            ): ServerRequestContract | ResponseContract {
                ran.push('first');

                return next.requestReceived(received);
            }
        }

        class Second {
            requestReceived(
                received: ServerRequestContract,
                next: RequestReceivedHandlerContract,
            ): ServerRequestContract | ResponseContract {
                ran.push('second');

                return next.requestReceived(received);
            }
        }

        const container = new Container();
        container.setSingleton(First.name, new First());
        container.setSingleton(Second.name, new Second());

        const handler = new RequestReceivedHandler(container, First, Second, First);

        expect(handler.requestReceived(request)).toBe(request);
        expect(ran).toStrictEqual(['first', 'second', 'first']);
    });

    it.for(VectorLoaderFixture.provide('http.middleware.handler.request-received-handler.request-received'))(
        'request-received: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { ran, result } = MiddlewareVectorFixture.run(input, RequestReceivedHandler, (handler) =>
                    handler.requestReceived(request),
                );

                return { ran, shortCircuited: result !== request && result instanceof Response };
            });
        },
    );
});
