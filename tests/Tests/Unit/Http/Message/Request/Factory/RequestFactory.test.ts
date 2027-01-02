/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ProtocolVersion } from '../../../../../../../src/Valkyrja/Http/Message/Enum/ProtocolVersion.ts';
import { HttpMessageInvalidProtocolVersionException } from '../../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpMessageInvalidProtocolVersionException.ts';
import { RequestMethod } from '../../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { UploadedFileCollection } from '../../../../../../../src/Valkyrja/Http/Message/File/Collection/UploadedFileCollection.ts';
import { ParsedJsonParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/ParsedJsonParamCollection.ts';
import { JsonServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/JsonServerRequest.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { HttpHeaderInvalidNameException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidNameException.ts';
import { HttpHeaderInvalidValueException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { HttpUriInvalidFromStringException } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Throwable/Exception/HttpUriInvalidFromStringException.ts';
import { Stream } from '../../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { UploadedFileFactory } from '../../../../../../../src/Valkyrja/Http/Message/File/Factory/UploadedFileFactory.ts';
import { UploadedFile } from '../../../../../../../src/Valkyrja/Http/Message/File/UploadedFile.ts';
import { ParsedRequestBody } from '../../../../../../../src/Valkyrja/Http/Message/Request/Data/ParsedRequestBody.ts';
import { RequestFactory } from '../../../../../../../src/Valkyrja/Http/Message/Request/Factory/RequestFactory.ts';
import { HttpRequestInvalidMethodException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestInvalidMethodException.ts';
import { NodeRequestFixture } from '../../../../../Fixtures/Http/Message/Request/NodeRequestFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { IncomingMessage } from 'node:http';

function nodeRequest(
    // headers and socket are widened off Partial<IncomingMessage> rather than intersected with it:
    // an intersection keeps the original member types, so `socket` would be `Socket & object` and
    // reject the minimal doubles these tests pass.
    overrides: Omit<Partial<IncomingMessage>, 'headers' | 'socket'> & {
        headers?: Record<string, unknown>;
        socket?: object;
    } = {},
): IncomingMessage {
    return {
        headers: {
            host: 'example.com',
            cookie: 'session=abc',
            'x-test': 'value',
            'x-multi': ['a', 'b'],
            'x-null': null,
        },
        socket: {},
        url: '/path?q=1&q=2&q=3&single=x',
        method: 'GET',
        httpVersion: '1.1',
        ...overrides,
    } as unknown as IncomingMessage;
}

interface VectorRawRequestInput {
    readonly method: string;
    readonly target: string;
    readonly protocol: string;
    readonly secure: boolean;
    readonly headers: [name: string, value: string][];
}

/**
 * Build the node request of a raw request, as Node reads it: each header name is in lower case.
 */
function vectorNodeRequest(input: VectorRawRequestInput): IncomingMessage {
    return NodeRequestFixture.make({
        method: input.method,
        url: input.target,
        httpVersion: input.protocol.replace('HTTP/', ''),
        encrypted: input.secure,
        headers: Object.fromEntries(input.headers.map(([name, value]) => [name.toLowerCase(), value])),
    });
}

describe('RequestFactory', () => {
    it('builds a server request from a node request', () => {
        const request = RequestFactory.fromNodeRequest(nodeRequest());

        expect(request).toBeInstanceOf(ServerRequest);
        expect(request.getMethod()).toBe(RequestMethod.GET);
        expect(request.getUri().getHost()).toBe('example.com');
        expect(request.getCookieParams().get('session')).toBe('abc');
        expect(request.getQueryParams().getValues('q')).toStrictEqual(['1', '2', '3']);
        expect(request.getQueryParams().get('single')).toBe('x');
        expect(request.getHeaders().has('x-multi')).toBe(true);
        expect(request.getHeaders().has('x-null')).toBe(false);
    });

    it('decodes the query parameters once', () => {
        const request = RequestFactory.fromNodeRequest(
            nodeRequest({ url: '/?a=b+c%20d&e%5B%5D=%2526&caf%C3%A9=100%' }),
        );

        expect(request.getQueryParams().getAll()).toStrictEqual({
            a: ['b c d'],
            'e[]': ['%26'],
            café: ['100%'],
        });
    });

    it.each(['__proto__', 'constructor', 'toString'])('reads %s as a plain name', (name) => {
        const sent = RequestFactory.fromNodeRequest(
            nodeRequest({ url: `/?${name}=1&${name}=2`, headers: { cookie: `${name}=1; ${name}=2` } }),
        );
        const empty = RequestFactory.fromNodeRequest(nodeRequest({ url: '/', headers: {} }));

        expect(sent.getQueryParams().getValues(name)).toStrictEqual(['1', '2']);
        expect(sent.getCookieParams().getValues(name)).toStrictEqual(['1', '2']);
        expect(empty.getQueryParams().has(name)).toBe(false);
        expect(empty.getQueryParams().get(name)).toBeUndefined();
    });

    it('builds a json server request', () => {
        const request = RequestFactory.jsonFromNodeRequest(nodeRequest());

        expect(request).toBeInstanceOf(JsonServerRequest);
        expect(request.getUri().getHost()).toBe('example.com');
        expect(request.getCookieParams().get('session')).toBe('abc');
        expect(request.getQueryParams().get('single')).toBe('x');
        expect(request.getParsedJson()).toBeInstanceOf(ParsedJsonParamCollection);
        expect(request.getUploadedFiles()).toBeInstanceOf(UploadedFileCollection);
    });

    it('reads the JSON of a body', () => {
        const request = RequestFactory.jsonFromNodeRequest(
            nodeRequest({ headers: { 'content-type': 'application/json' } }),
            new TextEncoder().encode('{"name":"é"}'),
        );

        expect(request.getParsedJson().get('name')).toBe('é');
    });

    it.each(['fromNodeRequest', 'jsonFromNodeRequest'] as const)('gives the parsed body to %s', (method) => {
        const file = UploadedFileFactory.create({ stream: new Stream(), fileName: 'a.txt' });
        const parsedBody = new ParsedRequestBody({ a: ['1', '2'] }, { b: [file] });

        const request = RequestFactory[method](nodeRequest({ headers: {} }), new Uint8Array(), parsedBody);

        expect(request.getParsedBody().getAll()).toStrictEqual({ a: ['1', '2'] });
        expect(request.getUploadedFiles().get('b')).toBe(file);
    });

    it('uses https when the socket is encrypted', () => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ socket: { encrypted: true } }));

        expect(request.getUri().isSecure()).toBe(true);
    });

    it.each([
        ['http://other.example:81/path?q=1', 'http://other.example:81/path?q=1'],
        ['HTTPS://other.example/path?q=1', 'http://other.example/path?q=1'],
        ['http://user:pass@other.example/path?q=1', 'http://other.example/path?q=1'],
        ['/path/http://other.example/?q=1', 'http://example.com/path/http://other.example/?q=1'],
    ])('reads the address of the request line %s', (url, address) => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ url }));

        expect(String(request.getUri())).toBe(address);
        expect(request.getQueryParams().get('q')).toBe('1');
    });

    it('replaces the host header with the host of a full uri target', () => {
        const request = RequestFactory.fromNodeRequest(
            nodeRequest({ url: 'http://user:pass@shop.example:8080?next=/admin' }),
        );

        expect(request.getUri().toString()).toBe('http://shop.example:8080/?next=/admin');
        expect(request.getHeaders().getHeaderLine('Host')).toBe('shop.example:8080');
        expect(request.getHeaders().getHeaderLine('X-Test')).toBe('value');
    });

    it.each(['http:///cart', 'http://a@b@c/cart', 'http://a b/cart'])('rejects the full uri target `%s`', (url) => {
        expect(() => RequestFactory.fromNodeRequest(nodeRequest({ url }))).toThrow(HttpUriInvalidFromStringException);
    });

    it.each([
        ['*', '*', ''],
        ['*@evil.example/admin?a=1?b', '*@evil.example/admin', 'a=1?b'],
        ['.evil.example/', '.evil.example/', ''],
        [':81/admin', ':81/admin', ''],
        ['ftp://evil.example/admin?a=1', '/admin', 'a=1'],
    ])('keeps the target `%s` out of the host', (url, path, query) => {
        const headers = { host: 'h.example:8080' };
        const request = RequestFactory.fromNodeRequest(nodeRequest({ method: 'OPTIONS', url, headers }));

        expect(request.getUri().getHostPort()).toBe('h.example:8080');
        expect(request.getUri().getPath()).toBe(path);
        expect(request.getUri().getQuery()).toBe(query);
        expect(request.getHeaders().getHeaderLine('Host')).toBe('h.example:8080');
    });

    it('reads the path of a CONNECT request with a full uri', () => {
        const request = RequestFactory.fromNodeRequest(
            nodeRequest({ method: 'CONNECT', url: 'http://shop.example/cart' }),
        );

        expect(request.getUri().toString()).toBe('http://shop.example/cart');
    });

    it('reads the target of a CONNECT request as the host and the port', () => {
        const uri = RequestFactory.fromNodeRequest(
            nodeRequest({ method: 'CONNECT', url: 'other.example:443' }),
        ).getUri();

        expect(uri.getHost()).toBe('other.example');
        expect(uri.getPort()).toBe(443);
        expect(uri.getPath()).toBe('');
    });

    it('rejects a CONNECT request whose target is not a host', () => {
        expect(() => RequestFactory.fromNodeRequest(nodeRequest({ method: 'CONNECT', url: '/path' }))).toThrow(
            HttpUriInvalidFromStringException,
        );
    });

    it.each(['http:///admin/x', 'http://\\admin/x', 'http://\\@admin/x', 'http://a\\b/x', 'http://user\\@admin/x'])(
        'rejects the address %s, which has no valid host',
        (url) => {
            expect(() => RequestFactory.fromNodeRequest(nodeRequest({ url }))).toThrow(
                HttpUriInvalidFromStringException,
            );
        },
    );

    it.each(['a/../b', 'a?b', 'a#b', 'a\\b', 'user@a', 'a b', 'a|b', 'a%zz', 'a%4', '::1', 'a:b', 'a:99999'])(
        'rejects the host header %s',
        (host) => {
            expect(() => RequestFactory.fromNodeRequest(nodeRequest({ headers: { host } }))).toThrow(
                HttpUriInvalidFromStringException,
            );
        },
    );

    it('names the host in the error for a host that is not valid', () => {
        expect(() => RequestFactory.fromNodeRequest(nodeRequest({ headers: { host: 'a|b' } }))).toThrow('a|b');
    });

    it.each(['1.2.3.999', 'a%41', 'my_host:8080', 'example.com:'])('accepts the host header %s', (host) => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ headers: { host } }));

        expect(request.getUri().getPath()).toBe('/path');
        expect(request.getQueryParams().get('single')).toBe('x');
    });

    it.each([
        ['/a/../b', '/a/../b'],
        ['/a\\b', '/a%5Cb'],
    ])('keeps the path of the request line %s', (url, path) => {
        expect(RequestFactory.fromNodeRequest(nodeRequest({ url })).getUri().getPath()).toBe(path);
    });

    it('accepts an IPv6 address with a port as the host header', () => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ headers: { host: '[::1]:8080' } }));

        expect(String(request.getUri())).toBe('http://[::1]:8080/path?q=1&q=2&q=3&single=x');
    });

    it('keeps the path when the host header is empty', () => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ headers: { host: '' } }));

        expect(String(request.getUri())).toBe('http://localhost/path?q=1&q=2&q=3&single=x');
    });

    it('uses each step that a subclass replaces', () => {
        class TrustedHostRequestFactory extends RequestFactory {
            protected static override getRequestAddress(): string {
                return 'https://trusted.example/fixed';
            }

            protected static override getProtocolVersion(): ProtocolVersion {
                return ProtocolVersion.V3;
            }
        }

        for (const request of [
            TrustedHostRequestFactory.fromNodeRequest(nodeRequest()),
            TrustedHostRequestFactory.jsonFromNodeRequest(nodeRequest()),
        ]) {
            expect(request.getUri().toString()).toBe('https://trusted.example/fixed');
            expect(request.getProtocolVersion()).toBe(ProtocolVersion.V3);
        }
    });

    it('defaults the host and url when missing', () => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ headers: {}, url: undefined, method: undefined }));

        expect(request.getUri().getHost()).toBe('localhost');
        expect(request.getUri().getPath()).toBe('/');
        expect(request.getServerParams().get('method')).toBe('GET');
    });

    it.each([
        ['1.0', ProtocolVersion.V1],
        ['2', ProtocolVersion.V2],
        ['2.0', ProtocolVersion.V2],
        ['3', ProtocolVersion.V3],
        ['3.0', ProtocolVersion.V3],
        ['1.1', ProtocolVersion.V1_1],
    ])('maps http version %s to a protocol', (httpVersion, protocol) => {
        const request = RequestFactory.fromNodeRequest(nodeRequest({ httpVersion }));

        expect(request.getProtocolVersion()).toBe(protocol);
    });

    it.each(['PROPFIND', 'PURGE', 'get', '', 'ANY'])('rejects the request method `%s`', (method) => {
        expect(() => RequestFactory.fromNodeRequest(nodeRequest({ method }))).toThrow(
            HttpRequestInvalidMethodException,
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.request.factory.request-factory.from-globals'))(
        'from-globals: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { server } = input as { server: Record<string, string> };
                const request = RequestFactory.fromGlobals(server);
                const uri = request.getUri();

                return {
                    method: request.getMethod(),
                    protocol: request.getProtocolVersion(),
                    requestTarget: request.getRequestTarget(),
                    uri: uri.toString(),
                    scheme: uri.getScheme(),
                    host: uri.getHost(),
                    port: uri.getPort(),
                    path: uri.getPath(),
                    query: uri.getQuery(),
                    fragment: uri.getFragment(),
                    headers: Object.fromEntries(
                        Object.entries(request.getHeaders().getAll()).map(([name, header]) => [
                            name,
                            [header.getHeaderLine()],
                        ]),
                    ),
                    cookies: request.getCookieParams().getAll(),
                    serverParams: request.getServerParams().getAll(),
                    xhr: request.isXmlHttpRequest(),
                };
            });
        },
    );

    it('builds a request from the server variables with the body, the form and the files', () => {
        const file = new UploadedFile(null, new Stream());
        const request = RequestFactory.fromGlobals(
            { REQUEST_METHOD: 'POST', REQUEST_URI: '/users?id=1&id=2', QUERY_STRING: 'id=1&id=2' },
            Buffer.from('name=a'),
            new ParsedRequestBody({ name: ['a'] }, { avatar: [file] }),
        );

        expect(request).not.toBeInstanceOf(JsonServerRequest);
        expect(request.getBody().toString()).toBe('name=a');
        expect(request.getQueryParams().getValues('id')).toStrictEqual(['1', '2']);
        expect(request.getParsedBody().getAll()).toStrictEqual({ name: ['a'] });
        expect(request.getUploadedFiles().getAll()).toStrictEqual({ avatar: [file] });
    });

    it('builds a json request from the server variables', () => {
        const request = RequestFactory.jsonFromGlobals(
            { REQUEST_METHOD: 'POST', CONTENT_TYPE: 'application/json' },
            Buffer.from('{"name":"a"}'),
            new ParsedRequestBody({ id: ['1'] }),
        );

        expect(request).toBeInstanceOf(JsonServerRequest);
        expect(request.getMethod()).toBe(RequestMethod.POST);
        expect(request.getParsedJson().get('name')).toBe('a');
        expect(request.getParsedBody().get('id')).toBe('1');
    });

    it('rejects the request method ANY in the server variables', () => {
        expect(() => RequestFactory.fromGlobals({ REQUEST_METHOD: 'ANY' })).toThrow(HttpRequestInvalidMethodException);
    });

    it.each([
        ['HTTP/2.0', ProtocolVersion.V2],
        ['HTTP/3.0', ProtocolVersion.V3],
        ['2.0', ProtocolVersion.V2],
    ])('maps the server protocol %s', (protocol, expected) => {
        expect(RequestFactory.fromGlobals({ SERVER_PROTOCOL: protocol }).getProtocolVersion()).toBe(expected);
    });

    it.each(['', 'HTTP/', 'HTTP/4', 'HTTP/1.2', 'http/1.1', 'FTP/1.1', 'HTTP/HTTP/1.1', 'HTTP/1.1\n', 'HTTP/2.0.0'])(
        'rejects the server protocol `%s`',
        (protocol) => {
            expect(() => RequestFactory.fromGlobals({ SERVER_PROTOCOL: protocol })).toThrow(
                HttpMessageInvalidProtocolVersionException,
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.factory.request-factory.from-raw-request'))(
        'from-raw-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const request = RequestFactory.fromNodeRequest(vectorNodeRequest(input as VectorRawRequestInput));
                const uri = request.getUri();

                return {
                    method: request.getMethod(),
                    protocol: request.getProtocolVersion(),
                    requestTarget: request.getRequestTarget(),
                    uri: uri.toString(),
                    scheme: uri.getScheme(),
                    host: uri.getHost(),
                    port: uri.getPort(),
                    path: uri.getPath(),
                    query: uri.getQuery(),
                    fragment: uri.getFragment(),
                    headers: Object.fromEntries(
                        Object.values(request.getHeaders().getAll()).map((header) => [
                            header.getNormalizedName(),
                            header.getValues().map(String),
                        ]),
                    ),
                    cookies: request.getCookieParams().getAll(),
                    xhr: request.isXmlHttpRequest(),
                };
            });
        },
    );

    it('replaces the host header with the host of a full request uri', () => {
        const request = RequestFactory.fromGlobals({
            REQUEST_URI: 'http://shop.example:8080/cart',
            HTTP_HOST: 'other.example',
        });

        expect(request.getHeaders().getHeaderLine('Host')).toBe('shop.example:8080');
        expect(request.getUri().toString()).toBe('http://shop.example:8080/cart');
    });

    it('gives a host header to a full request uri that comes with none', () => {
        const request = RequestFactory.fromGlobals({ REQUEST_URI: 'http://shop.example/cart' });

        expect(request.getHeaders().getHeaderLine('Host')).toBe('shop.example');
    });

    it('rejects a server variable that gives no valid header', () => {
        expect(() => RequestFactory.fromGlobals({ HTTP_: 'a' })).toThrow(HttpHeaderInvalidNameException);
        expect(() => RequestFactory.fromGlobals({ HTTP_A: '\u0100' })).toThrow(HttpHeaderInvalidValueException);
    });

    it('rejects a host header in the server variables that is not a valid host', () => {
        expect(() => RequestFactory.fromGlobals({ HTTP_HOST: 'a b' })).toThrow(HttpUriInvalidFromStringException);
    });
});
