/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { JsonServerRequestContract } from './Contract/JsonServerRequestContract.ts';
import type { UriContract } from '../Uri/Contract/UriContract.ts';
import type { HeaderCollectionContract } from '../Header/Collection/Contract/HeaderCollectionContract.ts';
import type { StreamContract } from '../Stream/Contract/StreamContract.ts';
import type { UploadedFileCollectionContract } from '../File/Collection/Contract/UploadedFileCollectionContract.ts';
import type { CookieParamCollectionContract } from '../Param/Contract/CookieParamCollectionContract.ts';
import type { ParsedBodyParamCollectionContract } from '../Param/Contract/ParsedBodyParamCollectionContract.ts';
import type { ParsedJsonParamCollectionContract } from '../Param/Contract/ParsedJsonParamCollectionContract.ts';
import type { QueryParamCollectionContract } from '../Param/Contract/QueryParamCollectionContract.ts';
import type { ServerParamCollectionContract } from '../Param/Contract/ServerParamCollectionContract.ts';
import { ServerRequest } from './ServerRequest.ts';
import { HeaderCollection } from '../Header/Collection/HeaderCollection.ts';
import { CookieParamCollection } from '../Param/CookieParamCollection.ts';
import { ParsedBodyParamCollection } from '../Param/ParsedBodyParamCollection.ts';
import { ParsedJsonParamCollection } from '../Param/ParsedJsonParamCollection.ts';
import { QueryParamCollection } from '../Param/QueryParamCollection.ts';
import { ServerParamCollection } from '../Param/ServerParamCollection.ts';
import { UploadedFileCollection } from '../File/Collection/UploadedFileCollection.ts';
import { ContentTypeValue } from '../Constant/ContentTypeValue.ts';
import { HeaderName } from '../Constant/HeaderName.ts';
import { ProtocolVersion } from '../Enum/ProtocolVersion.ts';
import { RequestMethod } from '../Enum/RequestMethod.ts';
import { Stream } from '../Stream/Stream.ts';
import { HttpRequestInvalidJsonBodyException } from './Throwable/Exception/HttpRequestInvalidJsonBodyException.ts';
import { Uri } from '../Uri/Uri.ts';
import { ObjectFactory } from '../../../Type/Object/Factory/ObjectFactory.ts';

export class JsonServerRequest extends ServerRequest implements JsonServerRequestContract {
    // A deeper body can exceed the call stack of the code that reads it
    protected static readonly MAX_DEPTH: number = 512;

    protected parsedJson: ParsedJsonParamCollectionContract;

    constructor(
        uri: UriContract = new Uri(),
        method: RequestMethod = RequestMethod.GET,
        body: StreamContract = new Stream(),
        headers: HeaderCollectionContract = new HeaderCollection(),
        protocol: ProtocolVersion = ProtocolVersion.V1_1,
        server: ServerParamCollectionContract = new ServerParamCollection(),
        cookies: CookieParamCollectionContract = new CookieParamCollection(),
        query: QueryParamCollectionContract = new QueryParamCollection(),
        parsedBody: ParsedBodyParamCollectionContract = new ParsedBodyParamCollection(),
        parsedJson: ParsedJsonParamCollectionContract = new ParsedJsonParamCollection(),
        files: UploadedFileCollectionContract = new UploadedFileCollection(),
    ) {
        super(uri, method, body, headers, protocol, server, cookies, query, parsedBody, files);
        this.parsedJson = parsedJson;

        // The parameters, such as the charset, are not part of the media type
        const mediaType = headers.getHeaderLine(HeaderName.CONTENT_TYPE).replace(/;.*/s, '').trim().toLowerCase();

        if (mediaType === ContentTypeValue.APPLICATION_JSON) {
            const bodyContents = body.toString();

            if (bodyContents !== '') {
                this.parsedJson = ParsedJsonParamCollection.fromArray(this.parseBody(bodyContents));
            }
        }
    }

    /**
     * Parse a JSON body, which must be an object or an array.
     */
    protected parseBody(contents: string): object {
        let parsed: unknown;

        try {
            parsed = JSON.parse(contents);
        } catch (error) {
            throw new HttpRequestInvalidJsonBodyException('The body is not valid JSON', { cause: error });
        }

        if (typeof parsed !== 'object' || parsed === null) {
            throw new HttpRequestInvalidJsonBodyException('The JSON body must be an object or an array');
        }

        const maxDepth = (this.constructor as typeof JsonServerRequest).MAX_DEPTH;

        if (this.isTooDeep(parsed, maxDepth)) {
            throw new HttpRequestInvalidJsonBodyException(
                `The JSON body must not nest more than ${String(maxDepth)} levels`,
            );
        }

        return parsed;
    }

    /**
     * Determine whether a parsed value nests more objects and arrays than a given number of levels.
     */
    protected isTooDeep(value: unknown, levels: number): boolean {
        if (typeof value !== 'object' || value === null) {
            return false;
        }

        return levels === 0 || Object.values(value).some((child) => this.isTooDeep(child, levels - 1));
    }

    getParsedJson(): ParsedJsonParamCollectionContract {
        return this.parsedJson;
    }

    withParsedJson(params: ParsedJsonParamCollectionContract): this {
        const clone = ObjectFactory.clone(this);
        clone.parsedJson = params;
        return clone;
    }
}
