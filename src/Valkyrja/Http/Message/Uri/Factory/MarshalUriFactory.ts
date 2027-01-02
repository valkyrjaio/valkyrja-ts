/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { HeaderContract } from '../../Header/Contract/HeaderContract.ts';
import type { UriContract } from '../Contract/UriContract.ts';
import { HostPortAccumulator } from '../Data/HostPortAccumulator.ts';
import { Scheme } from '../Enum/Scheme.ts';
import { HttpUriInvalidFromStringException } from '../Throwable/Exception/HttpUriInvalidFromStringException.ts';
import { Uri } from '../Uri.ts';

export abstract class MarshalUriFactory {
    /** An IP literal or a name, and a port. */
    static readonly HOST: RegExp = /^(\[[\w:.~!$&'()*+,;=-]+\]|(?:[\w.~!$&'()*+,;=-]|%[\da-f]{2})+)(?::(\d*))?$/i;

    /**
     * Marshal the uri from the server variables and the headers.
     */
    static marshalUriFromServer(server: Record<string, string>, headers: Record<string, HeaderContract>): UriContract {
        let uri: UriContract = new Uri();

        uri = this.addSchemeToUri(uri, server, headers);
        uri = this.addHostAndPortToUri(uri, server, headers);

        return this.addPathQueryAndFragmentToUri(uri, server);
    }

    /**
     * Get the line of a header by its name in any letter case, or an empty string.
     */
    static getHeader(headerName: string, headers: Record<string, HeaderContract>): string {
        const name = headerName.toLowerCase();

        return (
            Object.entries(headers)
                .find(([key]) => key.toLowerCase() === name)?.[1]
                .getHeaderLine() ?? ''
        );
    }

    /**
     * Marshal the host and the port from the headers and the server variables.
     */
    static marshalHostAndPortFromHeaders(
        accumulator: HostPortAccumulator,
        server: Record<string, string>,
        headers: Record<string, HeaderContract>,
    ): void {
        // RFC 9112, section 3.2.2: the host of a full uri target replaces the Host header
        const host = this.getHostFromFullUriTarget(server.REQUEST_URI ?? '') || this.getHeader('host', headers);

        if (host !== '') {
            this.marshalHostAndPortFromHeader(accumulator, host);

            return;
        }

        if (server.SERVER_NAME === undefined) {
            return;
        }

        accumulator.host = server.SERVER_NAME;
        accumulator.port = Number(server.SERVER_PORT ?? 0);

        if (server.SERVER_ADDR !== undefined && /^\[[\da-f:]+\]$/i.test(accumulator.host)) {
            this.marshalIpv6HostAndPort(accumulator, server.SERVER_ADDR);
        }
    }

    /**
     * Marshal the request uri from the server variables, or the root path when no variable holds one.
     */
    static marshalRequestUri(server: Record<string, string>): string {
        // IIS 7 with URL Rewrite gives the encoded url in the other variables
        if (server.IIS_WasUrlRewritten === '1' && server.UNENCODED_URL) {
            return server.UNENCODED_URL;
        }

        const requestUri = server.HTTP_X_REWRITE_URL || server.HTTP_X_ORIGINAL_URL || server.REQUEST_URI;

        if (requestUri) {
            return this.stripHostFromTarget(requestUri);
        }

        return server.ORIG_PATH_INFO || '/';
    }

    /**
     * Get the host, with its port, from a request target that is a full uri, or undefined for any other target.
     */
    static getHostFromFullUriTarget(target: string): string | undefined {
        const [, authority] = /^https?:\/\/([^/?#]*)/i.exec(target) ?? [];

        return authority?.replace(/^[^@\\]*@/, '');
    }

    /**
     * Strip the scheme and the host from a request target that is a full uri.
     */
    static stripHostFromTarget(target: string): string {
        const path = target.replace(/^[^/:]+:\/\/[^/?#]+/, '');

        // RFC 9110, section 4.2.3: an empty path is equal to the root path
        return path === target || path.startsWith('/') ? path : `/${path}`;
    }

    /**
     * Strip the query string from a path.
     */
    static stripQueryString(path: string): string {
        return path.replace(/\?.*/s, '');
    }

    /**
     * Add the scheme to the uri.
     */
    protected static addSchemeToUri(
        uri: UriContract,
        server: Record<string, string>,
        headers: Record<string, HeaderContract>,
    ): UriContract {
        return uri.withScheme(this.shouldSchemeBeSetToHttps(server, headers) ? Scheme.HTTPS : Scheme.HTTP);
    }

    /**
     * Add the host and the port to the uri.
     */
    protected static addHostAndPortToUri(
        uri: UriContract,
        server: Record<string, string>,
        headers: Record<string, HeaderContract>,
    ): UriContract {
        const accumulator = new HostPortAccumulator();

        this.marshalHostAndPortFromHeaders(accumulator, server, headers);

        if (accumulator.host === '') {
            return uri;
        }

        uri = uri.withHost(accumulator.host);

        return accumulator.port !== 0 ? uri.withPort(accumulator.port) : uri;
    }

    /**
     * Add the path, the query, and the fragment to the uri.
     */
    protected static addPathQueryAndFragmentToUri(uri: UriContract, server: Record<string, string>): UriContract {
        const path = this.stripQueryString(this.marshalRequestUri(server));
        const fragment = path.indexOf('#');

        return uri
            .withPath(fragment === -1 ? path : path.slice(0, fragment))
            .withQuery(server.QUERY_STRING ?? '')
            .withFragment(fragment === -1 ? '' : path.slice(fragment));
    }

    /**
     * Determine whether the server or a proxy received the request over https.
     */
    protected static shouldSchemeBeSetToHttps(
        server: Record<string, string>,
        headers: Record<string, HeaderContract>,
    ): boolean {
        return (
            (server.HTTPS !== undefined && server.HTTPS !== 'off') ||
            this.getHeader('x-forwarded-proto', headers) === (Scheme.HTTPS as string)
        );
    }

    /**
     * Marshal the host and the port from the host header.
     */
    protected static marshalHostAndPortFromHeader(accumulator: HostPortAccumulator, header: string): void {
        const [, host, port] = this.HOST.exec(header) ?? [];

        if (host === undefined) {
            throw new HttpUriInvalidFromStringException(`Invalid host \`${header}\` provided`);
        }

        accumulator.host = host;
        accumulator.port = Number(port ?? 0);
    }

    /**
     * Marshal the host and the port from the address of an IPv6 server.
     */
    protected static marshalIpv6HostAndPort(accumulator: HostPortAccumulator, address: string): void {
        accumulator.host = `[${address}]`;
        accumulator.port = accumulator.port > 0 ? accumulator.port : 80;

        // A server can report the last group of the address as the port
        if (address.endsWith(`:${String(accumulator.port)}`)) {
            accumulator.port = 0;
        }
    }
}
