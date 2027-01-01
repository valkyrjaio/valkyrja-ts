/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { RedirectResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/RedirectResponse.ts';
import { HttpRequestInvalidRedirectStatusCodeException } from '../../../../../../src/Valkyrja/Http/Message/Response/Throwable/Exception/HttpRequestInvalidRedirectStatusCodeException.ts';
import { Scheme } from '../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';
import { ServerRequest } from '../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';

import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { HeaderCollectionContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly headers?: VectorHeaderInput[];
    readonly uri?: string;
    readonly newUri?: string;
    readonly path?: string;
    readonly requestUri?: string;
    readonly referer?: string;
}

type VectorResponseField = 'status' | 'reason' | 'protocol' | 'headers' | 'body' | 'location';

/**
 * Build a request stub that holds a host and an optional referer.
 */
function requestWith(host: string, referer = ''): ServerRequestContract {
    return {
        getUri: () => new Uri(Scheme.HTTPS, '', '', host, 0, '/'),
        getHeaders: () => new HeaderCollection(...(referer ? [new Header('Referer', referer)] : [])),
    } as unknown as ServerRequestContract;
}

/**
 * Build a header collection from a vector list of headers, or undefined to keep the default.
 */
function vectorHeaders(headers: VectorHeaderInput[] | undefined): HeaderCollection | undefined {
    return headers === undefined
        ? undefined
        : new HeaderCollection(...headers.map((header): Header => new Header(header.name, ...header.values)));
}

/**
 * Project a header collection to a map of the lower-case header name to the list of values.
 */
function projectHeaders(headers: HeaderCollectionContract): Record<string, string[]> {
    return Object.fromEntries(
        Object.values(headers.getAll()).map((header) => [
            header.getName().toLowerCase(),
            header.getValues().map(String),
        ]),
    );
}

/**
 * Project a response to the named vector fields.
 */
function projectResponse(response: ResponseContract, ...fields: VectorResponseField[]): Record<string, unknown> {
    const getters: Record<VectorResponseField, () => unknown> = {
        status: () => response.getStatusCode(),
        reason: () => response.getReasonPhrase(),
        protocol: () => response.getProtocolVersion(),
        headers: () => projectHeaders(response.getHeaders()),
        body: () => response.getBody().toString(),
        location: () => response.getHeaders().getHeaderLine(HeaderName.LOCATION),
    };

    return Object.fromEntries(fields.map((field) => [field, getters[field]()]));
}

describe('RedirectResponse', () => {
    it('defaults to a 302 redirect with a location header', () => {
        const response = new RedirectResponse(new Uri(Scheme.HTTPS, '', '', 'example.com', 0, '/home'));

        expect(response.getStatusCode()).toBe(StatusCode.FOUND);
        expect(response.getHeaders().getHeaderLine('Location')).toContain('/home');
    });

    it('rejects a non-redirect status code', () => {
        expect(() => new RedirectResponse(undefined, StatusCode.OK)).toThrow(
            new HttpRequestInvalidRedirectStatusCodeException('Invalid redirect status code 200 used.'),
        );
    });

    it('replaces a location header that the caller gives', () => {
        const headers = new HeaderCollection(new Header('Location', '/caller'), new Header('X-Test', 'value'));
        const response = new RedirectResponse(new Uri(Scheme.EMPTY, '', '', '', 0, '/uri'), undefined, headers);

        expect(response.getHeaders().getHeaderLine('Location')).toBe('/uri');
        expect(response.getHeaders().getHeaderLine('X-Test')).toBe('value');
    });

    it.each([
        ['the constructor', new RedirectResponse()],
        ['createFromUri', RedirectResponse.createFromUri()],
        ['back', new RedirectResponse().back(requestWith('example.com', 'http://other.com/elsewhere'))],
    ])('gives the default uri of %s no user info', (_, response) => {
        expect(response.getUri().getUsername()).toBe('');
        expect(response.getUri().getPassword()).toBe('');
    });

    it('exposes and replaces the uri immutably', () => {
        const response = new RedirectResponse();
        const uri = new Uri(Scheme.HTTPS, '', '', 'example.com', 0, '/next');

        expect(response.withUri(uri).getUri()).toBe(uri);
        expect(response.createFromUri(uri).getStatusCode()).toBe(StatusCode.FOUND);
    });

    it('builds a secure redirect from a request host', () => {
        const response = new RedirectResponse().secure('/dashboard', requestWith('example.com'));

        expect(response.getUri().getScheme()).toBe(Scheme.HTTPS);
        expect(response.getUri().getHost()).toBe('example.com');
    });

    it('redirects back to the root when there is no referer', () => {
        const response = new RedirectResponse().back(requestWith('example.com'));

        expect(response.getUri().getPath()).toBe('/');
        expect(response.getUri().getHost()).toBe('');
    });

    it('redirects back to the root when the referer is an external host', () => {
        const response = new RedirectResponse().back(requestWith('example.com', 'http://other.com/elsewhere'));

        expect(response.getUri().getHost()).toBe('');
    });

    it.each(['https:/example.com', 'https://example.com:99999/', '//'])(
        'redirects back to the root when the referer is %s',
        (referer) => {
            const response = new RedirectResponse().back(requestWith('example.com', referer));

            expect(response.getUri().toString()).toBe('/');
        },
    );

    it('redirects back to an internal referer when the host matches', () => {
        const response = new RedirectResponse().back(requestWith('example.com', 'http://example.com/dashboard'));

        expect(response.getUri().getHost()).toBe('example.com');
        expect(response.getUri().getPath()).toBe('/dashboard');
    });

    it('applies defaults when creating from a uri with no arguments', () => {
        expect(RedirectResponse.createFromUri().getStatusCode()).toBe(StatusCode.FOUND);
        expect(new RedirectResponse().createFromUri().getStatusCode()).toBe(StatusCode.FOUND);
    });

    it('falls back to the root path when the uri stringifies to empty', () => {
        const response = new RedirectResponse().withUri(new Uri(Scheme.EMPTY, '', '', '', 0, ''));

        expect(response.getHeaders().getHeaderLine('Location')).toBe('/');
    });

    it.for(VectorLoaderFixture.provide('http.message.response.redirect-response.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = new RedirectResponse(
                    args.uri === undefined ? undefined : UriFactory.fromString(args.uri),
                    args.status,
                    vectorHeaders(args.headers),
                );

                return {
                    ...projectResponse(response, 'status', 'reason', 'location', 'body'),
                    uri: response.getUri().toString(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.redirect-response.create-from-uri'))(
        'create-from-uri: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = RedirectResponse.createFromUri(
                    args.uri === undefined ? undefined : UriFactory.fromString(args.uri),
                    args.status,
                    vectorHeaders(args.headers),
                );

                return {
                    ...projectResponse(response, 'status', 'reason', 'location', 'body'),
                    uri: response.getUri().toString(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.redirect-response.with-uri'))(
        'with-uri: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = new RedirectResponse(
                    args.uri === undefined ? undefined : UriFactory.fromString(args.uri),
                ).withUri(UriFactory.fromString(args.newUri ?? ''));

                return { uri: response.getUri().toString(), ...projectResponse(response, 'location') };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.redirect-response.secure'))(
        'secure: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const request = new ServerRequest(UriFactory.fromString(args.requestUri ?? ''));
                const response = new RedirectResponse().secure(args.path ?? '', request);

                return { uri: response.getUri().toString(), ...projectResponse(response, 'location') };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.redirect-response.back'))(
        'back: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const headers =
                    args.referer === undefined
                        ? new HeaderCollection()
                        : new HeaderCollection(new Header(HeaderName.REFERER, args.referer));
                const request = new ServerRequest(
                    UriFactory.fromString(args.requestUri ?? ''),
                    undefined,
                    undefined,
                    headers,
                );
                const response = new RedirectResponse().back(request);

                return { uri: response.getUri().toString(), ...projectResponse(response, 'location') };
            });
        },
    );
});
