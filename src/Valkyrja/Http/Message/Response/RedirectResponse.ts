/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { RedirectResponseContract } from './Contract/RedirectResponseContract.ts';
import type { HeaderCollectionContract } from '../Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ServerRequestContract } from '../Request/Contract/ServerRequestContract.ts';
import type { UriContract } from '../Uri/Contract/UriContract.ts';
import { Response } from './Response.ts';
import { Message } from '../Trait/Message.ts';
import { HeaderCollection } from '../Header/Collection/HeaderCollection.ts';
import { Location } from '../Header/Location.ts';
import { Uri } from '../Uri/Uri.ts';
import { UriFactory } from '../Uri/Factory/UriFactory.ts';
import { Stream } from '../Stream/Stream.ts';
import { Scheme } from '../Uri/Enum/Scheme.ts';
import { StatusCode, statusCodeIsRedirect } from '../Enum/StatusCode.ts';
import { HttpRequestInvalidRedirectStatusCodeException } from './Throwable/Exception/HttpRequestInvalidRedirectStatusCodeException.ts';

export class RedirectResponse extends Response implements RedirectResponseContract {
    protected uri: UriContract;

    constructor(
        uri: UriContract = new Uri(Scheme.EMPTY, '', '', '', 0, '/'),
        statusCode: StatusCode = StatusCode.FOUND,
        headers: HeaderCollectionContract = new HeaderCollection(),
    ) {
        if (!statusCodeIsRedirect(statusCode)) {
            throw new HttpRequestInvalidRedirectStatusCodeException(
                `Invalid redirect status code ${String(statusCode)} used.`,
            );
        }
        super(new Stream(), statusCode, Message.injectHeader(RedirectResponse.getHeaderFromUri(uri), headers, true));
        this.uri = uri;
    }

    static createFromUri(
        uri: UriContract | null = null,
        statusCode: StatusCode | null = null,
        headers: HeaderCollectionContract | null = null,
    ): RedirectResponse {
        return new this(
            uri ?? new Uri(Scheme.EMPTY, '', '', '', 0, '/'),
            statusCode ?? StatusCode.FOUND,
            headers ?? new HeaderCollection(),
        );
    }

    getUri(): UriContract {
        return this.uri;
    }

    withUri(uri: UriContract): this {
        const headers = this.headers.withHeader(RedirectResponse.getHeaderFromUri(uri));
        const clone = this.withHeaders(headers);
        clone.uri = uri;
        return clone;
    }

    secure(path: string, request: ServerRequestContract): this {
        const requestUri = request.getUri();
        const uri = new Uri(Scheme.HTTPS, '', '', requestUri.getHost(), requestUri.getPort(), path);
        return this.withUri(uri);
    }

    back(request: ServerRequestContract): this {
        const refererLine = request.getHeaders().getHeaderLine('Referer') || '/';
        const root = new Uri(Scheme.EMPTY, '', '', '', 0, '/');
        let refererUri: UriContract;

        try {
            refererUri = UriFactory.fromString(refererLine);
        } catch {
            // A client writes the header, so an invalid one is no error of the application
            return this.withUri(root);
        }

        return this.withUri(this.isInternalUri(request, refererUri) ? refererUri : root);
    }

    createFromUri(
        uri?: UriContract | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): this {
        return (this.constructor as typeof RedirectResponse).createFromUri(
            uri ?? null,
            statusCode ?? null,
            headers ?? null,
        ) as this;
    }

    protected isInternalUri(request: ServerRequestContract, uri: UriContract): boolean {
        const host = uri.getHost();
        return !host || host === request.getUri().getHost();
    }

    protected static getHeaderFromUri(uri: UriContract): Location {
        const uriString = uri.toString() || '/';
        return new Location(uriString);
    }
}
