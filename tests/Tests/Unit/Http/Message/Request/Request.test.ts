/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { Request } from '../../../../../../src/Valkyrja/Http/Message/Request/Request.ts';
import { HttpRequestInvalidRequestTargetException } from '../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestInvalidRequestTargetException.ts';
import { Scheme } from '../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

interface VectorHeader {
    readonly name: string;
    readonly values: string[];
}

function vectorHeaderCollection(headers: VectorHeader[]): HeaderCollection {
    return new HeaderCollection(...headers.map((header): Header => new Header(header.name, ...header.values)));
}

interface VectorRequestInput {
    readonly uri?: string;
    readonly headers?: VectorHeader[];
    readonly method?: string;
    readonly requestTarget?: string;
    readonly newUri?: string;
    readonly preserveHost?: boolean;
}

function vectorRequest(input: VectorRequestInput): Request {
    return new Request(
        input.uri === undefined ? undefined : UriFactory.fromString(input.uri),
        undefined,
        undefined,
        input.headers === undefined ? undefined : vectorHeaderCollection(input.headers),
    );
}

function vectorRequestProjection(request: Request): Record<string, string> {
    return {
        method: request.getMethod(),
        requestTarget: request.getRequestTarget(),
        uri: request.getUri().toString(),
        host: request.getHeaders().getHeaderLine(HeaderName.HOST),
    };
}

describe('Request', () => {
    it.each([
        ['http://example.com', '/'],
        ['http://example.com?a=1', '/?a=1'],
        ['http://example.com/path?a=1', '/path?a=1'],
    ])('builds the request target of %s', (uri, requestTarget) => {
        expect(new Request(UriFactory.fromString(uri)).getRequestTarget()).toBe(requestTarget);
    });

    it('defaults to a GET request and adds a host header from the uri', () => {
        const request = new Request(new Uri(Scheme.HTTP, '', '', 'example.com', 8080, '/path'));

        expect(request.getMethod()).toBe(RequestMethod.GET);
        expect(request.getHeaders().getHeaderLine(HeaderName.HOST)).toContain('example.com:8080');
    });

    it('derives the request target from the uri path and query', () => {
        expect(new Request(new Uri(Scheme.HTTP, '', '', 'h', 0, '/a', 'b=1')).getRequestTarget()).toBe('/a?b=1');
        expect(new Request().getRequestTarget()).toBe('/');
    });

    it('manages an explicit request target, rejecting whitespace', () => {
        const request = new Request();

        expect(request.withRequestTarget('/custom').getRequestTarget()).toBe('/custom');
        expect(() => request.withRequestTarget('has space')).toThrow(HttpRequestInvalidRequestTargetException);
    });

    it('manages the method immutably', () => {
        expect(new Request().withMethod(RequestMethod.POST).getMethod()).toBe(RequestMethod.POST);
    });

    it('replaces the uri and updates the host header', () => {
        const request = new Request();
        const uri = new Uri(Scheme.HTTP, '', '', 'other.com');

        const withUri = request.withUri(uri);
        expect(withUri.getUri()).toBe(uri);
        expect(withUri.getHeaders().getHeaderLine(HeaderName.HOST)).toContain('other.com');
    });

    it('does not change the host header for a hostless uri or when preserving the host', () => {
        const base = new Request(new Uri(Scheme.HTTP, '', '', 'example.com'));

        expect(base.withUri(new Uri()).getUri().getHost()).toBe('');
        expect(
            base
                .withUri(new Uri(Scheme.HTTP, '', '', 'new.com'), true)
                .getHeaders()
                .getHeaderLine(HeaderName.HOST),
        ).toContain('example.com');
    });

    it.for(VectorLoaderFixture.provide('http.message.request.request.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                vectorRequestProjection(vectorRequest(input as VectorRequestInput)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.request.with-method'))(
        'with-method: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new Request()
                    .withMethod(VectorAssertFixture.getNamedValue(RequestMethod, (input as VectorRequestInput).method))
                    .getMethod(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.request.with-request-target'))(
        'with-request-target: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vectorInput = input as VectorRequestInput;

                return vectorRequest(vectorInput)
                    .withRequestTarget(String(vectorInput.requestTarget))
                    .getRequestTarget();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.request.with-uri'))(
        'with-uri: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vectorInput = input as VectorRequestInput;
                const request = vectorRequest(vectorInput).withUri(
                    UriFactory.fromString(String(vectorInput.newUri)),
                    vectorInput.preserveHost ?? false,
                );

                return {
                    uri: request.getUri().toString(),
                    host: request.getHeaders().getHeaderLine(HeaderName.HOST),
                };
            });
        },
    );
});
