/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { TextResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/TextResponse.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { HeaderCollectionContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly headers?: VectorHeaderInput[];
    readonly text?: string;
    readonly content?: string;
}

type VectorResponseField = 'status' | 'reason' | 'protocol' | 'headers' | 'body' | 'location';

/**
 * Build a header collection from a vector list of headers, or undefined to keep the default.
 */
function vectorHeaders(headers: VectorHeaderInput[] | undefined): HeaderCollection | undefined {
    return headers === undefined
        ? undefined
        : new HeaderCollection(
              ...headers.map((header: VectorHeaderInput): Header => new Header(header.name, ...header.values)),
          );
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

    return Object.fromEntries(fields.map((field: VectorResponseField) => [field, getters[field]()]));
}

describe('TextResponse', () => {
    it('sets a plain text content type and writes the body', () => {
        const response = new TextResponse('hello');

        expect(response.getBody().getContents()).toBe('hello');
        expect(response.getHeaders().getHeaderLine(HeaderName.CONTENT_TYPE)).toContain('text/plain');
    });

    it('creates an instance via the static create', () => {
        const response = TextResponse.create('hi', StatusCode.CREATED);

        expect(response.getBody().getContents()).toBe('hi');
        expect(response.getStatusCode()).toBe(StatusCode.CREATED);
    });

    it('applies defaults when created with no arguments', () => {
        const response = TextResponse.create();

        expect(response.getBody().getContents()).toBe('');
        expect(response.getStatusCode()).toBe(StatusCode.OK);
    });

    it.for(VectorLoaderFixture.provide('http.message.response.text-response.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = new TextResponse(args.text, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'protocol', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.text-response.create'))(
        'create: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = TextResponse.create(args.content, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'protocol', 'headers', 'body');
            });
        },
    );
});
