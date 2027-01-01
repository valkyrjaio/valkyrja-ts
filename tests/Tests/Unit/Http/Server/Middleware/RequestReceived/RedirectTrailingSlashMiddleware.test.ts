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
import { Scheme } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { RedirectTrailingSlashMiddleware } from '../../../../../../../src/Valkyrja/Http/Server/Middleware/RequestReceived/RedirectTrailingSlashMiddleware.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';

const handler = {
    requestReceived: (request: ServerRequestContract): ServerRequestContract => request,
} as RequestReceivedHandlerContract;

function requestForPath(path: string): ServerRequestContract {
    return { getUri: () => new Uri(Scheme.HTTP, '', '', 'example.com', 0, path) } as unknown as ServerRequestContract;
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
});
