/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { RedirectResponse } from '../../../../../../../src/Valkyrja/Http/Message/Response/RedirectResponse.ts';
import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { Scheme } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { RedirectTrailingSlashMiddleware } from '../../../../../../../src/Valkyrja/Http/Server/Middleware/RequestReceived/RedirectTrailingSlashMiddleware.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { RequestReceivedHandler } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/RequestReceivedHandler.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';

const handler = {
    requestReceived: (request: ServerRequestContract): ServerRequestContract => request,
} as RequestReceivedHandlerContract;

function requestForPath(path: string): ServerRequestContract {
    return { getUri: () => new Uri(Scheme.HTTP, '', '', 'example.com', 0, path) } as unknown as ServerRequestContract;
}

interface RedirectInput {
    scheme?: Scheme;
    username?: string;
    password?: string;
    host?: string;
    port?: number;
    path: string;
    query?: string;
    fragment?: string;
}

describe('RedirectTrailingSlashMiddleware', () => {
    it('redirects a path with a trailing slash', () => {
        const result = new RedirectTrailingSlashMiddleware().requestReceived(requestForPath('/users/'), handler);

        expect(result).toBeInstanceOf(RedirectResponse);
    });

    it('passes through a path without a trailing slash', () => {
        const request = requestForPath('/users');

        expect(new RedirectTrailingSlashMiddleware().requestReceived(request, handler)).toBe(request);
    });

    it('passes through the root path', () => {
        const request = requestForPath('/');

        expect(new RedirectTrailingSlashMiddleware().requestReceived(request, handler)).toBe(request);
    });

    it.each([
        ['/foo/', '/foo'],
        ['/foo/bar//', '/foo/bar'],
        ['//evil.example/', '/evil.example'],
        ['///evil.example/foo/', '/evil.example/foo'],
        ['/\\evil.example/', '/%5Cevil.example'],
    ])('redirects %s on the same host, with the query and the fragment', (path, location) => {
        const uri = new Uri(Scheme.HTTPS, 'user', 'secret', 'example.com', 8443, path, 'a=1', 'top');
        const request = { getUri: () => uri } as unknown as ServerRequestContract;

        const result = new RedirectTrailingSlashMiddleware().requestReceived(request, handler) as ResponseContract;

        expect(result.getStatusCode()).toBe(StatusCode.FOUND);
        expect(result.getHeaders().getHeaderLine(HeaderName.LOCATION)).toBe(`${location}?a=1#top`);
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.server.middleware.request-received.redirect-trailing-slash-middleware.request-received',
        ),
    )('request-received: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { scheme, username, password, host, port, path, query, fragment } = input as RedirectInput;
            const uri = new Uri(scheme, username, password, host, port, path, query, fragment);
            const result = new RedirectTrailingSlashMiddleware().requestReceived(
                new ServerRequest(uri),
                new RequestReceivedHandler(),
            );
            const response = result instanceof Response ? result : null;

            return {
                redirected: response !== null,
                status: response?.getStatusCode() ?? null,
                location: response?.getHeaders().getHeaderLine(HeaderName.LOCATION) ?? null,
            };
        });
    });
});
