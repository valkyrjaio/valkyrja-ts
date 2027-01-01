/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { HtmlResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/HtmlResponse.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';
import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';

import type { HeaderCollectionContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly headers?: VectorHeaderInput[];
    readonly html?: string;
    readonly content?: string;
}

type VectorResponseField = 'status' | 'reason' | 'protocol' | 'headers' | 'body' | 'location';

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

describe('HtmlResponse', () => {
    it('sets an html content type and writes the body', () => {
        const response = new HtmlResponse('<p>hi</p>');

        expect(response.getBody().getContents()).toBe('<p>hi</p>');
        expect(response.getHeaders().getHeaderLine(HeaderName.CONTENT_TYPE)).toContain('text/html');
    });

    it.for(VectorLoaderFixture.provide('http.message.response.html-response.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = new HtmlResponse(args.html, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'protocol', 'headers', 'body');
            });
        },
    );

    it('creates an instance from a content, a status and headers', () => {
        const headers = new HeaderCollection(new Header('X-Test', 'a'));
        const response = HtmlResponse.create('<p>hi</p>', StatusCode.CREATED, headers);

        expect(response).toBeInstanceOf(HtmlResponse);
        expect(response.getBody().toString()).toBe('<p>hi</p>');
        expect(response.getStatusCode()).toBe(StatusCode.CREATED);
        expect(response.getHeaders().getHeaderLine('X-Test')).toBe('a');
    });

    it('applies defaults when created with no arguments', () => {
        const response = HtmlResponse.create();

        expect(response.getBody().toString()).toBe('');
        expect(response.getStatusCode()).toBe(StatusCode.OK);
    });

    it.for(VectorLoaderFixture.provide('http.message.response.html-response.create'))(
        'create: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = HtmlResponse.create(args.content, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'protocol', 'headers', 'body');
            });
        },
    );
});
