/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { UriContract } from '../../Uri/Contract/UriContract.ts';
import type { IncomingMessage } from 'node:http';
import { ServerRequest } from '../ServerRequest.ts';
import { ParsedRequestBody } from '../Data/ParsedRequestBody.ts';
import { JsonServerRequest } from '../JsonServerRequest.ts';
import { HttpRequestInvalidMethodException } from '../Throwable/Exception/HttpRequestInvalidMethodException.ts';
import { HeaderCollection } from '../../Header/Collection/HeaderCollection.ts';
import { Header } from '../../Header/Header.ts';
import { CookieParamCollection } from '../../Param/CookieParamCollection.ts';
import { QueryParamCollection } from '../../Param/QueryParamCollection.ts';
import { ServerParamCollection } from '../../Param/ServerParamCollection.ts';
import { ParamFactory } from '../../Param/Factory/ParamFactory.ts';
import { ParsedBodyParamCollection } from '../../Param/ParsedBodyParamCollection.ts';
import { ParsedJsonParamCollection } from '../../Param/ParsedJsonParamCollection.ts';
import { UploadedFileCollection } from '../../File/Collection/UploadedFileCollection.ts';
import { CookieFactory } from '../../Header/Factory/CookieFactory.ts';
import { HeaderFactory } from '../../Header/Factory/HeaderFactory.ts';
import { ProtocolVersion, protocolVersionFrom } from '../../Enum/ProtocolVersion.ts';
import { RequestMethod, requestMethodFrom } from '../../Enum/RequestMethod.ts';
import { Stream } from '../../Stream/Stream.ts';
import { MarshalUriFactory } from '../../Uri/Factory/MarshalUriFactory.ts';
import { UriFactory } from '../../Uri/Factory/UriFactory.ts';
import { HttpUriInvalidFromStringException } from '../../Uri/Throwable/Exception/HttpUriInvalidFromStringException.ts';

export abstract class RequestFactory {
    static fromNodeRequest(req: IncomingMessage, body?: Uint8Array, parsedBody?: ParsedRequestBody): ServerRequest {
        return this.buildFromNodeRequest(req, body, parsedBody);
    }

    static jsonFromNodeRequest(
        req: IncomingMessage,
        body?: Uint8Array,
        parsedBody?: ParsedRequestBody,
    ): JsonServerRequest {
        return this.getJsonRequest(this.fromNodeRequest(req, body, parsedBody));
    }

    /**
     * Build a request from the server variables that a CGI server or a proxy gives.
     *
     * @throws HttpHeaderInvalidNameException when a variable gives no valid header name
     * @throws HttpHeaderInvalidValueException when a variable gives no valid header value
     * @throws HttpMessageInvalidProtocolVersionException when the server names no known protocol version
     * @throws HttpRequestInvalidMethodException when the server names no known method
     * @throws HttpUriInvalidFromStringException when the request names no valid host
     * @throws HttpUriInvalidPortException when the request names no valid port
     */
    static fromGlobals(
        server: Record<string, string>,
        body: Uint8Array = new Uint8Array(),
        parsedBody: ParsedRequestBody = new ParsedRequestBody(),
    ): ServerRequest {
        const host = MarshalUriFactory.getHostFromFullUriTarget(server['REQUEST_URI'] ?? '');
        const rawHeaders = HeaderFactory.marshalHeaders(server);

        // RFC 9112, section 3.2.2: the host of a full uri target replaces the Host header
        if (host) {
            rawHeaders['host'] = host;
        }

        const headers = new HeaderCollection(
            ...Object.entries(rawHeaders).map(([name, value]) => new Header(name, value)),
        );
        const uri = MarshalUriFactory.marshalUriFromServer(server, headers.getAll());

        return new ServerRequest(
            uri,
            this.getRequestMethod(server['REQUEST_METHOD'] ?? RequestMethod.GET),
            this.getBodyStream(body),
            headers,
            this.getProtocolVersionFromServer(server),
            new ServerParamCollection(server),
            new CookieParamCollection(CookieFactory.parseCookieHeader(headers.getHeaderLine('cookie'))),
            new QueryParamCollection(ParamFactory.getGrouped(new URLSearchParams(uri.getQuery()))),
            new ParsedBodyParamCollection(parsedBody.parsedBody),
            new UploadedFileCollection(parsedBody.files),
        );
    }

    /**
     * Build a json request from the server variables that a CGI server or a proxy gives.
     *
     * @throws HttpHeaderInvalidNameException when a variable gives no valid header name
     * @throws HttpHeaderInvalidValueException when a variable gives no valid header value
     * @throws HttpMessageInvalidProtocolVersionException when the server names no known protocol version
     * @throws HttpRequestInvalidJsonBodyException when the body is not valid JSON
     * @throws HttpRequestInvalidMethodException when the server names no known method
     * @throws HttpUriInvalidFromStringException when the request names no valid host
     * @throws HttpUriInvalidPortException when the request names no valid port
     */
    static jsonFromGlobals(
        server: Record<string, string>,
        body?: Uint8Array,
        parsedBody?: ParsedRequestBody,
    ): JsonServerRequest {
        return this.getJsonRequest(this.fromGlobals(server, body, parsedBody));
    }

    /**
     * Get the json request that holds the parts of a request.
     */
    protected static getJsonRequest(request: ServerRequest): JsonServerRequest {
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

    protected static buildFromNodeRequest(
        req: IncomingMessage,
        body: Uint8Array = new Uint8Array(),
        parsedBody: ParsedRequestBody = new ParsedRequestBody(),
    ): ServerRequest {
        const uri = this.getRequestUri(req);
        const host = MarshalUriFactory.getHostFromFullUriTarget(req.url ?? '');

        // RFC 9112, section 3.2.2: the host of a full uri target replaces the Host header
        const rawHeaders = host === undefined ? req.headers : { ...req.headers, host };
        const headers: Header[] = [];

        for (const [name, value] of Object.entries(rawHeaders)) {
            if (value == null) {
                continue;
            }
            const headerValue = Array.isArray(value) ? value.join(', ') : value;
            headers.push(new Header(name, headerValue));
        }

        const headerCollection = new HeaderCollection(...headers);

        const cookieHeader = rawHeaders.cookie ?? '';
        const cookies = cookieHeader ? CookieFactory.parseCookieHeader(cookieHeader) : {};
        const query = ParamFactory.getGrouped(new URLSearchParams(uri.getQuery()));

        const serverParams: Record<string, string | string[]> = {
            method: req.method ?? 'GET',
            httpVersion: req.httpVersion,
        };

        const protocol = this.getProtocolVersion(req.httpVersion);
        const method = this.getRequestMethod(req.method ?? 'GET');

        return new ServerRequest(
            uri,
            method,
            this.getBodyStream(body),
            headerCollection,
            protocol,
            new ServerParamCollection(serverParams),
            new CookieParamCollection(cookies),
            new QueryParamCollection(query),
            new ParsedBodyParamCollection(parsedBody.parsedBody),
            new UploadedFileCollection(parsedBody.files),
        );
    }

    /**
     * Get the uri of a request.
     */
    protected static getRequestUri(req: IncomingMessage): UriContract {
        const uri = UriFactory.fromString(this.getRequestAddress(req));
        const target = req.url ?? '/';

        if (!this.isOtherTarget(req, target)) {
            return uri;
        }

        const path = MarshalUriFactory.stripHostFromTarget(target);

        return uri.withPath(MarshalUriFactory.stripQueryString(path)).withQuery(path.replace(/^[^?]*\??/, ''));
    }

    /**
     * Determine whether a target is no path, no full uri, and no host, such as the `*` of `OPTIONS *`.
     */
    protected static isOtherTarget(req: IncomingMessage, target: string): boolean {
        return !/^(?:\/|https?:\/\/|$)/i.test(target) && req.method !== (RequestMethod.CONNECT as string);
    }

    /**
     * Get the full address that a request names.
     */
    protected static getRequestAddress(req: IncomingMessage): string {
        // A request line can hold the full address. Its scheme is only a claim of the client.
        const scheme = (req.socket as { encrypted?: boolean }).encrypted ? 'https' : 'http';
        const target = req.url ?? '/';
        const targetHost = MarshalUriFactory.getHostFromFullUriTarget(target);

        // The target of a CONNECT request is a host and a port, and no path
        const isHost = req.method === (RequestMethod.CONNECT as string) && targetHost === undefined;
        const host = targetHost ?? (isHost ? target : req.headers.host || 'localhost');

        // The uri percent-encodes the other characters of a host, so a host that is not valid stops here
        if (!MarshalUriFactory.HOST.test(host)) {
            throw new HttpUriInvalidFromStringException(`Invalid host \`${host}\` provided`);
        }

        // Any other target would become a part of the host here
        const hasPath = !isHost && !this.isOtherTarget(req, target);

        return `${scheme}://${host}${hasPath ? MarshalUriFactory.stripHostFromTarget(target) : ''}`;
    }

    /**
     * Get the request method from its name.
     *
     * @throws HttpRequestInvalidMethodException when no request can name the method
     */
    protected static getRequestMethod(name: string): RequestMethod {
        const method = requestMethodFrom(name);

        // A lookup for ANY finds a route of each method, so no request can name it
        if (method === RequestMethod.ANY) {
            throw new HttpRequestInvalidMethodException('Unknown request method: ANY');
        }

        return method;
    }

    /**
     * Get a stream of the bytes of a body.
     */
    protected static getBodyStream(body: Uint8Array): Stream {
        return new Stream(Buffer.from(body.buffer, body.byteOffset, body.byteLength));
    }

    /**
     * Get the protocol version from the server variables.
     *
     * @throws HttpMessageInvalidProtocolVersionException when the server names no known protocol version
     */
    protected static getProtocolVersionFromServer(server: Record<string, string>): ProtocolVersion {
        const protocol = server['SERVER_PROTOCOL'] ?? ProtocolVersion.V1_1;

        // A server can report HTTP/2 and HTTP/3 with a minor version, which neither one has
        return protocolVersionFrom(protocol.replace(/^HTTP\//, '').replace(/^([23])\.0$/, '$1'));
    }

    protected static getProtocolVersion(httpVersion: string): ProtocolVersion {
        // RFC 9110, section 2.5: the minor version 0 of HTTP/2 and HTTP/3 is implied
        return protocolVersionFrom(httpVersion.replace(/^([23])\.0$/, '$1'));
    }
}
