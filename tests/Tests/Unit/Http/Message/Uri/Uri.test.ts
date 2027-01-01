/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import type { UriContract } from '../../../../../../src/Valkyrja/Http/Message/Uri/Contract/UriContract.ts';

import { Scheme } from '../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { HttpUriInvalidPortException } from '../../../../../../src/Valkyrja/Http/Message/Uri/Throwable/Exception/HttpUriInvalidPortException.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorConsumerExceptionFixture } from '../../../../Fixtures/Vector/VectorConsumerExceptionFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('Uri', () => {
    it('derives the default port from the scheme and normalizes the host', () => {
        const uri = new Uri(Scheme.HTTPS, 'user', 'pass', 'Example.com', 0, '/path', 'a=1', 'frag');

        expect(uri.getScheme()).toBe(Scheme.HTTPS);
        expect(uri.isSecure()).toBe(true);
        expect(uri.getHost()).toBe('example.com');
        expect(uri.getUserInfo()).toBe('user:pass');
        expect(uri.getUsername()).toBe('user');
        expect(uri.getPassword()).toBe('pass');
        expect(uri.getPath()).toBe('/path');
        expect(uri.getQuery()).toBe('a=1');
        expect(uri.getFragment()).toBe('frag');
        // 443 is the standard https port, so getPort hides it.
        expect(uri.getPort()).toBe(0);
        expect(uri.getAuthority()).toBe('user:pass@example.com');
    });

    it('keeps a non-standard port in the authority and host:port', () => {
        const uri = new Uri(Scheme.HTTP, '', '', 'example.com', 8080, '/path', 'a=1', 'frag');

        expect(uri.hasPort()).toBe(true);
        expect(uri.getPort()).toBe(8080);
        expect(uri.getHostPort()).toBe('example.com:8080');
        expect(uri.getSchemeHostPort()).toBe('http://example.com:8080');
        expect(uri.getAuthority()).toBe('example.com:8080');
        expect(uri.toString()).toBe('http://example.com:8080/path?a=1#frag');
    });

    it('leaves the port out of the host and port when there is no host', () => {
        expect(new Uri(Scheme.EMPTY, '', '', '', 8080).getHostPort()).toBe('');
    });

    it('returns empty authority and defaults for an empty uri', () => {
        const uri = new Uri();

        expect(uri.getScheme()).toBe(Scheme.EMPTY);
        expect(uri.isSecure()).toBe(false);
        expect(uri.getAuthority()).toBe('');
        expect(uri.getHostPort()).toBe('');
        expect(uri.hasPort()).toBe(false);
    });

    it('recomputes the port when changing the scheme of a default-port uri', () => {
        const uri = new Uri(Scheme.HTTP, '', '', 'example.com');

        expect(uri.withScheme(Scheme.HTTPS).isSecure()).toBe(true);
        expect(uri.getScheme()).toBe(Scheme.HTTP);

        // A uri with no scheme has port 0, so changing the scheme recomputes the port.
        const portless = new Uri(Scheme.EMPTY, '', '', 'example.com');
        expect(portless.withScheme(Scheme.HTTPS).isSecure()).toBe(true);
    });

    it.each([
        [Scheme.HTTP, 0, Scheme.HTTPS, 'https://example.com'],
        [Scheme.HTTP, 80, Scheme.HTTPS, 'https://example.com'],
        [Scheme.HTTPS, 443, Scheme.HTTP, 'http://example.com'],
        [Scheme.HTTPS, 0, Scheme.EMPTY, '//example.com'],
        [Scheme.HTTP, 8080, Scheme.HTTPS, 'https://example.com:8080'],
        [Scheme.EMPTY, 80, Scheme.HTTPS, 'https://example.com:80'],
    ])('changes the scheme %j with the port %d to %j', (scheme, port, newScheme, expected) => {
        const uri = new Uri(scheme, '', '', 'example.com', port).withScheme(newScheme);

        expect(uri.toString()).toBe(expected);
    });

    it('manages user info immutably and clears the password without a user', () => {
        const uri = new Uri(Scheme.HTTP, 'user', 'pass', 'example.com');

        expect(uri.withUsername('other').getUserInfo()).toBe('other:pass');
        expect(uri.withPassword('secret').getUserInfo()).toBe('user:secret');
        expect(uri.withUserInfo('', 'pass').getUserInfo()).toBe('');
    });

    it('manages the remaining components immutably', () => {
        const uri = new Uri(Scheme.HTTP, '', '', 'example.com');

        expect(uri.withHost('other.com').getHost()).toBe('other.com');
        expect(uri.withPort(8443).getPort()).toBe(8443);
        expect(uri.withPath('/new').getPath()).toBe('/new');
        expect(uri.withQuery('b=2').getQuery()).toBe('b=2');
        expect(uri.withFragment('top').getFragment()).toBe('top');
    });

    it('validates ports', () => {
        expect(() => new Uri(Scheme.HTTP, '', '', 'example.com', 70000)).toThrow(HttpUriInvalidPortException);
        expect(() => new Uri(Scheme.HTTP, '', '', 'example.com').withPort(-1)).toThrow(HttpUriInvalidPortException);
    });

    it('builds the scheme-host-port only when both a host and scheme are present', () => {
        expect(new Uri(Scheme.HTTP, '', '', 'example.com').getSchemeHostPort()).toBe('http://example.com');
        expect(new Uri(Scheme.EMPTY, '', '', 'example.com').getSchemeHostPort()).toBe('example.com');
        expect(new Uri(Scheme.HTTP, '', '', '').getSchemeHostPort()).toBe('');
    });

    it('filters the host in withHost the same way as the constructor', () => {
        const uri = new Uri(Scheme.HTTP, '', '', 'example.com');

        expect(uri.withHost('EXAMPLE.COM').getHost()).toBe('example.com');
        expect(uri.withHost('exa mple.com').getHost()).toBe('exa%20mple.com');
        expect(uri.withHost('[::1]').getHost()).toBe('[::1]');
        expect(uri.withHost('EXAMPLE.COM').getHost()).toBe(new Uri(Scheme.HTTP, '', '', 'EXAMPLE.COM').getHost());
    });

    it('filters the user info in withUserInfo the same way as the constructor', () => {
        const uri = new Uri(Scheme.HTTP, '', '', 'example.com');

        expect(uri.withUserInfo('user name', 'p@ss').getUserInfo()).toBe('user%20name:p%40ss');
        // The colon that separates the username from the password stays unencoded.
        expect(uri.withUserInfo('user', 'pass').getUserInfo()).toBe('user:pass');
        // A value that is already encoded is not encoded a second time.
        expect(uri.withUserInfo('us%C3%A9r').getUserInfo()).toBe('us%C3%A9r');
        expect(uri.withUserInfo('user name', 'p@ss').getUserInfo()).toBe(
            new Uri(Scheme.HTTP, 'user name', 'p@ss', 'example.com').getUserInfo(),
        );
    });

    it('encodes every component in the uri string', () => {
        const uri = new Uri(Scheme.HTTPS, 'user', 'p@ss', 'EXAMPLE.com', 0, '/a b', 'q=1 2', 'f g');

        expect(uri.toString()).toBe('https://user:p%40ss@example.com/a%20b?q=1%202#f%20g');
    });
});

type VectorUriInput = Record<string, unknown>;

/**
 * Map a scheme value to the Scheme case that holds it.
 */
function toScheme(value: unknown): Scheme {
    const scheme = Object.values(Scheme).find((candidate: Scheme): boolean => candidate === value);

    if (scheme === undefined) {
        throw new VectorConsumerExceptionFixture(`No Scheme case holds \`${String(value)}\``);
    }

    return scheme;
}

/**
 * Create a uri from the named constructor arguments of a vector input; an omitted argument takes the default.
 */
function createVectorUri(input: unknown): Uri {
    const args = input as VectorUriInput;

    return new Uri(
        'scheme' in args ? toScheme(args['scheme']) : undefined,
        args['username'] as string | undefined,
        args['password'] as string | undefined,
        args['host'] as string | undefined,
        args['port'] as number | undefined,
        args['path'] as string | undefined,
        args['query'] as string | undefined,
        args['fragment'] as string | undefined,
    );
}

/**
 * Project every part of a uri.
 */
function projectVectorUri(uri: UriContract): Record<string, unknown> {
    return {
        scheme: uri.getScheme(),
        username: uri.getUsername(),
        password: uri.getPassword(),
        userInfo: uri.getUserInfo(),
        host: uri.getHost(),
        port: uri.getPort(),
        hasPort: uri.hasPort(),
        path: uri.getPath(),
        query: uri.getQuery(),
        fragment: uri.getFragment(),
    };
}

/**
 * Project the user info parts of a uri.
 */
function projectUserInfo(uri: UriContract): Record<string, unknown> {
    return { username: uri.getUsername(), password: uri.getPassword(), userInfo: uri.getUserInfo() };
}

describe('Uri vectors', () => {
    it.for(VectorLoaderFixture.provide('http.message.uri.uri.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return projectVectorUri(createVectorUri(input));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.get-authority'))(
        'get-authority: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).getAuthority();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.get-host-port'))(
        'get-host-port: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).getHostPort();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.get-port'))(
        'get-port: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).getPort();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.get-scheme-host-port'))(
        'get-scheme-host-port: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).getSchemeHostPort();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.has-port'))(
        'has-port: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).hasPort();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.is-secure'))(
        'is-secure: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).isSecure();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.to-string'))(
        'to-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return createVectorUri(input).toString();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-fragment'))(
        'with-fragment: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return createVectorUri(uri).withFragment(String(value)).getFragment();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-host'))(
        'with-host: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return createVectorUri(uri).withHost(String(value)).getHost();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-password'))(
        'with-password: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return projectUserInfo(createVectorUri(uri).withPassword(String(value)));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-path'))(
        'with-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return createVectorUri(uri).withPath(String(value)).getPath();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-port'))(
        'with-port: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                const result = createVectorUri(uri).withPort(Number(value));

                return { port: result.getPort(), hasPort: result.hasPort() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-query'))(
        'with-query: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return createVectorUri(uri).withQuery(String(value)).getQuery();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-scheme'))(
        'with-scheme: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                const result = createVectorUri(uri).withScheme(toScheme(value));

                return { scheme: result.getScheme(), port: result.getPort(), hasPort: result.hasPort() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-user-info'))(
        'with-user-info: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                const { user, password } = value as { user: string; password?: string };

                return projectUserInfo(createVectorUri(uri).withUserInfo(user, password ?? ''));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.uri.with-username'))(
        'with-username: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { uri, value } = input as { uri: VectorUriInput; value: unknown };

                return projectUserInfo(createVectorUri(uri).withUsername(String(value)));
            });
        },
    );
});
