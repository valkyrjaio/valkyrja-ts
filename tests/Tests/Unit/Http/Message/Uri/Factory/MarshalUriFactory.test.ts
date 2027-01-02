/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import type { HeaderContract } from '../../../../../../../src/Valkyrja/Http/Message/Header/Contract/HeaderContract.ts';
import { Header } from '../../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { HostPortAccumulator } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Data/HostPortAccumulator.ts';
import { MarshalUriFactory } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Factory/MarshalUriFactory.ts';
import { HttpUriInvalidFromStringException } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Throwable/Exception/HttpUriInvalidFromStringException.ts';
import { HttpUriInvalidPortException } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Throwable/Exception/HttpUriInvalidPortException.ts';

import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

interface ServerInput {
    server: Record<string, string>;
    headers: Record<string, string>;
}

const headersOf = (headers: Record<string, string>): Record<string, HeaderContract> =>
    Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, new Header(name, value)]));

describe('MarshalUriFactory', () => {
    it.each(['a b', 'a/b', 'user@a', 'a%4', '::1', 'a:b'])('rejects the host header `%s`', (host) => {
        expect(() => MarshalUriFactory.marshalUriFromServer({}, headersOf({ Host: host }))).toThrow(
            new HttpUriInvalidFromStringException(`Invalid host \`${host}\` provided`),
        );
    });

    it.each(['abc', '80.5', '-1', '65536'])('rejects the server port `%s`', (port) => {
        expect(() => MarshalUriFactory.marshalUriFromServer({ SERVER_NAME: 'a', SERVER_PORT: port }, {})).toThrow(
            HttpUriInvalidPortException,
        );
    });

    it('lets a subclass override a step', () => {
        class TrustedUriFactory extends MarshalUriFactory {
            static override marshalRequestUri(): string {
                return '/fixed?a=1';
            }

            protected static override shouldSchemeBeSetToHttps(): boolean {
                return true;
            }
        }

        const uri = TrustedUriFactory.marshalUriFromServer({ REQUEST_URI: '/other', SERVER_NAME: 'a' }, {});

        expect(uri.toString()).toBe('https://a/fixed');
    });

    it('ends the host of a full uri target at a query or a fragment', () => {
        const marshal = (target: string): string =>
            MarshalUriFactory.marshalUriFromServer({ REQUEST_URI: target }, headersOf({ Host: 'other.example' }))
                .withQuery('')
                .toString();

        expect(marshal('http://user@shop.example:8080?next=/admin@b')).toBe('http://shop.example:8080/');
        expect(marshal('HTTP://shop.example#/admin')).toMatch(/^http:\/\/shop\.example\/#/);
        expect(marshal('/cart?next=http://shop.example/')).toBe('http://other.example/cart');
    });

    it('gives no slash to a target that has no host', () => {
        expect(MarshalUriFactory.stripHostFromTarget('*')).toBe('*');
        expect(MarshalUriFactory.stripHostFromTarget('http://shop.example')).toBe('/');
    });

    it('takes no port from a host header that ends in a colon', () => {
        const uri = MarshalUriFactory.marshalUriFromServer({}, headersOf({ Host: 'example.com:' }));

        expect(uri.getSchemeHostPort()).toBe('http://example.com');
    });
});

describe('MarshalUriFactory vectors', () => {
    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.get-header'))(
        'get-header: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { name, headers } = input as { name: string; headers: Record<string, string> };

                return MarshalUriFactory.getHeader(name, headersOf(headers));
            });
        },
    );

    it.for(
        VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-host-and-port-from-headers'),
    )('marshal-host-and-port-from-headers: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { server, headers } = input as ServerInput;
            const accumulator = new HostPortAccumulator();

            MarshalUriFactory.marshalHostAndPortFromHeaders(accumulator, server, headersOf(headers));

            return { host: accumulator.host, port: accumulator.port };
        });
    });

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-request-uri'))(
        'marshal-request-uri: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return MarshalUriFactory.marshalRequestUri(input as Record<string, string>);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-uri-from-server'))(
        'marshal-uri-from-server: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { server, headers } = input as ServerInput;
                const uri = MarshalUriFactory.marshalUriFromServer(server, headersOf(headers));

                return {
                    scheme: uri.getScheme(),
                    host: uri.getHost(),
                    port: uri.getPort(),
                    path: uri.getPath(),
                    query: uri.getQuery(),
                    fragment: uri.getFragment(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.strip-query-string'))(
        'strip-query-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return MarshalUriFactory.stripQueryString(String(input));
            });
        },
    );
});
