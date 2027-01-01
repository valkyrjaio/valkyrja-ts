/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { IncomingMessage } from 'node:http';
import { ServerRequest } from '../ServerRequest.ts';
import { JsonServerRequest } from '../JsonServerRequest.ts';
import { HttpRequestInvalidMethodException } from '../Throwable/Exception/HttpRequestInvalidMethodException.ts';
import { HeaderCollection } from '../../Header/Collection/HeaderCollection.ts';
import { Header } from '../../Header/Header.ts';
import { CookieParamCollection } from '../../Param/CookieParamCollection.ts';
import { QueryParamCollection } from '../../Param/QueryParamCollection.ts';
import { ServerParamCollection } from '../../Param/ServerParamCollection.ts';
import { ParsedBodyParamCollection } from '../../Param/ParsedBodyParamCollection.ts';
import { ParsedJsonParamCollection } from '../../Param/ParsedJsonParamCollection.ts';
import { UploadedFileCollection } from '../../File/Collection/UploadedFileCollection.ts';
import { CookieFactory } from '../../Header/Factory/CookieFactory.ts';
import { ProtocolVersion } from '../../Enum/ProtocolVersion.ts';
import { RequestMethod, requestMethodFrom } from '../../Enum/RequestMethod.ts';
import { Stream } from '../../Stream/Stream.ts';
import { UriFactory } from '../../Uri/Factory/UriFactory.ts';
import { HttpUriInvalidFromStringException } from '../../Uri/Throwable/Exception/HttpUriInvalidFromStringException.ts';

export abstract class RequestFactory {
    /** An IP literal or a name, and a port. */
    protected static readonly HOST: RegExp =
        /^(?:\[[\w:.~!$&'()*+,;=-]+\]|(?:[\w.~!$&'()*+,;=-]|%[\da-f]{2})+)(?::\d*)?$/i;

    static fromNodeRequest(req: IncomingMessage): ServerRequest {
        return this.buildFromNodeRequest(req);
    }

    static jsonFromNodeRequest(req: IncomingMessage): JsonServerRequest {
        const request = this.fromNodeRequest(req);

        return new JsonServerRequest(
            request.getUri(),
            request.getMethod(),
            request.getBody(),
            request.getHeaders(),
            request.getProtocolVersion(),
            request.getServerParams(),
            request.getCookieParams(),
            request.getQueryParams(),
            request.getParsedBody(),
            new ParsedJsonParamCollection(),
            request.getUploadedFiles(),
        );
    }

    protected static buildFromNodeRequest(req: IncomingMessage): ServerRequest {
        const rawHeaders = req.headers;
        const headers: Header[] = [];

        for (const [name, value] of Object.entries(rawHeaders)) {
            if (value == null) {
                continue;
            }
            const headerValue = Array.isArray(value) ? value.join(', ') : value;
            headers.push(new Header(name, headerValue));
        }

        const headerCollection = new HeaderCollection(...headers);

        const address = this.getRequestAddress(req);
        const uri = UriFactory.fromString(address);

        const cookieHeader = rawHeaders.cookie ?? '';
        const cookies = cookieHeader ? CookieFactory.parseCookieHeader(cookieHeader) : {};
        const searchParams = new URLSearchParams(uri.getQuery());
        const query: Record<string, string | string[]> = {};

        for (const [key, value] of searchParams.entries()) {
            const existing = query[key];
            if (existing === undefined) {
                query[key] = value;
            } else if (Array.isArray(existing)) {
                existing.push(value);
            } else {
                query[key] = [existing, value];
            }
        }

        const serverParams: Record<string, string | string[]> = {
            method: req.method ?? 'GET',
            httpVersion: req.httpVersion,
        };

        const protocol = this.getProtocolVersion(req.httpVersion);
        const method = requestMethodFrom(req.method ?? 'GET');

        // A lookup for ANY finds a route of each method, so no request can name it
        if (method === RequestMethod.ANY) {
            throw new HttpRequestInvalidMethodException('Unknown request method: ANY');
        }

        return new ServerRequest(
            uri,
            method,
            new Stream(),
            headerCollection,
            protocol,
            new ServerParamCollection(serverParams),
            new CookieParamCollection(cookies),
            new QueryParamCollection(query),
            new ParsedBodyParamCollection(),
            new UploadedFileCollection(),
        );
    }

    /**
     * Get the full address that a request names.
     */
    protected static getRequestAddress(req: IncomingMessage): string {
        const host = req.headers.host || 'localhost';
        const scheme = (req.socket as { encrypted?: boolean }).encrypted ? 'https' : 'http';
        const rawUrl = req.url ?? '/';

        // A request line can hold the full address. Its host wins over the Host header, but its
        // scheme is only a claim of the client.
        const target = rawUrl.replace(/^https?:\/\//i, '');

        // The uri percent-encodes the other characters of a host, so a host that is not valid stops here
        const authority = target === rawUrl ? host : target.replace(/[/?#].*$/s, '').replace(/^[^@\\]*@/, '');

        if (!this.HOST.test(authority)) {
            throw new HttpUriInvalidFromStringException(`Invalid host \`${authority}\` provided`);
        }

        return `${scheme}://${target === rawUrl ? host + rawUrl : target}`;
    }

    protected static getProtocolVersion(httpVersion: string): ProtocolVersion {
        switch (httpVersion) {
            case '1.0':
                return ProtocolVersion.V1;
            case '2':
            case '2.0':
                return ProtocolVersion.V2;
            case '3':
            case '3.0':
                return ProtocolVersion.V3;
            default:
                return ProtocolVersion.V1_1;
        }
    }
}
