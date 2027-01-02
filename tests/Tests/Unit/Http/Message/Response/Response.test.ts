/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { ProtocolVersion } from '../../../../../../src/Valkyrja/Http/Message/Enum/ProtocolVersion.ts';
import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { StatusText } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusText.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { Cookie } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Cookie.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { Stream } from '../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { SentResponseFixture } from '../../../../Fixtures/Http/Server/Vector/SentResponseFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { HeaderCollectionContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorCookieInput {
    readonly name: string;
    readonly value: string;
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly reason?: string;
    readonly protocol?: ProtocolVersion;
    readonly headers?: VectorHeaderInput[];
    readonly body?: string;
    readonly newBody?: string;
    readonly content?: string;
    readonly newStatus?: StatusCode;
    readonly cookies?: VectorCookieInput[];
    readonly cookie?: VectorCookieInput;
    readonly now?: number;
}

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
 * Project a response to the vector fields status, reason, protocol, headers, and body.
 */
function projectResponse(response: ResponseContract): Record<string, unknown> {
    return {
        status: response.getStatusCode(),
        reason: response.getReasonPhrase(),
        protocol: response.getProtocolVersion(),
        headers: projectHeaders(response.getHeaders()),
        body: response.getBody().toString(),
    };
}

/**
 * Construct a response from the vector status, headers, and body inputs.
 */
function vectorResponse(input: VectorResponseInput): Response {
    return new Response(
        input.body === undefined ? undefined : new Stream(input.body),
        input.status,
        vectorHeaders(input.headers),
    );
}

/**
 * Construct the response that a vector sends, with its reason phrase and its cookies.
 */
function vectorSentResponse(input: VectorResponseInput): ResponseContract {
    let response: ResponseContract = vectorResponse(input);

    if (input.protocol !== undefined && input.protocol !== ProtocolVersion.V1_1) {
        VectorAssertFixture.unsupported('Node writes HTTP/1.1 in every status line');
    }

    if (input.reason !== undefined) {
        response = response.withReasonPhrase(input.reason);
    }

    for (const cookie of input.cookies ?? []) {
        response = response.withCookie(new Cookie(cookie.name, cookie.value));
    }

    return response;
}

describe('Response', () => {
    it('defaults to a 200 OK response', () => {
        const response = new Response();

        expect(response.getStatusCode()).toBe(StatusCode.OK);
        expect(response.getReasonPhrase()).toBe(StatusText.OK);
    });

    it('creates a response with body content', () => {
        const response = Response.create('hello', StatusCode.CREATED);

        expect(response.getStatusCode()).toBe(StatusCode.CREATED);
        expect(response.getBody().getContents()).toBe('hello');
    });

    it('updates the status code and reason phrase immutably', () => {
        const response = new Response();

        const notFound = response.withStatusCode(StatusCode.NOT_FOUND);
        expect(notFound.getStatusCode()).toBe(StatusCode.NOT_FOUND);
        expect(notFound.getReasonPhrase()).toBe(StatusText.NOT_FOUND);

        expect(response.withReasonPhrase('Custom').getReasonPhrase()).toBe('Custom');
        expect(response.withReasonPhrase('').getReasonPhrase()).toBe(StatusText.OK);
    });

    it('adds and removes cookies via set-cookie headers', () => {
        const response = new Response();
        const cookie = new Cookie('session', 'abc');

        expect(response.withCookie(cookie).getHeaders().has(HeaderName.SET_COOKIE)).toBe(true);
        expect(response.withoutCookie(cookie).getHeaders().has(HeaderName.SET_COOKIE)).toBe(true);
    });

    it('creates a new instance through the instance create method', () => {
        const response = new Response().create('body', StatusCode.ACCEPTED);

        expect(response.getStatusCode()).toBe(StatusCode.ACCEPTED);
    });

    it('applies defaults when the instance create method is called with no arguments', () => {
        const response = new Response().create();

        expect(response.getStatusCode()).toBe(StatusCode.OK);
        expect(response.getBody().getContents()).toBe('');
    });

    it.for(VectorLoaderFixture.provide('http.message.response.response.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectResponse(vectorResponse(input as VectorResponseInput)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.create'))(
        'create: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;

                return projectResponse(Response.create(args.content, args.status, vectorHeaders(args.headers)));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.send-headers'))(
        'send-headers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                SentResponseFixture.getHeaderLines(vectorSentResponse(input as VectorResponseInput)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.send-http-line'))(
        'send-http-line: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                SentResponseFixture.getStatusLine(vectorSentResponse(input as VectorResponseInput)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.with-body'))(
        'with-body: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;

                return vectorResponse(args).withBody(new Stream(args.newBody)).getBody().toString();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.with-cookie'))(
        'with-cookie: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                let response = new Response();

                for (const cookie of (input as VectorResponseInput).cookies ?? []) {
                    response = response.withCookie(new Cookie(cookie.name, cookie.value));
                }

                return projectHeaders(response.getHeaders());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.with-protocol-version'))(
        'with-protocol-version: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new Response()
                    .withProtocolVersion((input as VectorResponseInput).protocol ?? ProtocolVersion.V1_1)
                    .getProtocolVersion(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.with-reason-phrase'))(
        'with-reason-phrase: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = vectorResponse(args).withReasonPhrase(args.reason ?? '');

                return { status: response.getStatusCode(), reason: response.getReasonPhrase() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.with-status-code'))(
        'with-status-code: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                let response = vectorResponse(args);

                if (args.reason !== undefined) {
                    response = response.withReasonPhrase(args.reason);
                }

                response = response.withStatusCode(args.newStatus ?? StatusCode.OK);

                return { status: response.getStatusCode(), reason: response.getReasonPhrase() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.response.without-cookie'))(
        'without-cookie: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;

                vi.useFakeTimers({ toFake: ['Date'] });
                vi.setSystemTime((args.now ?? 0) * 1000);

                try {
                    const cookie = new Cookie(args.cookie?.name ?? '', args.cookie?.value);

                    return projectHeaders(new Response().withoutCookie(cookie).getHeaders());
                } finally {
                    vi.useRealTimers();
                }
            });
        },
    );
});
