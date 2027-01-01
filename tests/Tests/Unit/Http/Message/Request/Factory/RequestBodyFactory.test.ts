/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Readable } from 'node:stream';

import { describe, expect, it } from 'vitest';

import { RequestBodyFactory } from '../../../../../../../src/Valkyrja/Http/Message/Request/Factory/RequestBodyFactory.ts';
import { HttpRequestBodyTooLargeException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestIncompleteBodyException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { NodeServerRequestFixture } from '../../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';

import type { IncomingMessage } from 'node:http';

const failing = (error: Error): IncomingMessage =>
    Object.assign(
        new Readable({
            read(): void {
                this.destroy(error);
            },
        }),
        { headers: {} },
    ) as unknown as IncomingMessage;

describe('RequestBodyFactory', () => {
    it('reads the bytes of each part, also where they are not valid UTF-8', async () => {
        const request = NodeServerRequestFixture.make('/', 'POST', {}, [
            Buffer.from([0xff, 0xc3]),
            Buffer.from([0xa9]),
        ]);

        const body = await RequestBodyFactory.fromNodeRequest(request, 3);

        expect([...body]).toStrictEqual([0xff, 0xc3, 0xa9]);
    });

    it('reads no bytes from a request with no body', async () => {
        const body = await RequestBodyFactory.fromNodeRequest(NodeServerRequestFixture.make(), 3);

        expect(body).toHaveLength(0);
    });

    it('accepts a content length as large as the limit', async () => {
        const request = NodeServerRequestFixture.make('/', 'POST', { 'content-length': '3' }, [Buffer.from('abc')]);

        await expect(RequestBodyFactory.fromNodeRequest(request, 3)).resolves.toHaveLength(3);
    });

    it('reads nothing where the content length is above the limit', async () => {
        const request = NodeServerRequestFixture.make('/', 'POST', { 'content-length': '4' }, [Buffer.from('abcd')]);

        await expect(RequestBodyFactory.fromNodeRequest(request, 3)).rejects.toThrow(
            new HttpRequestBodyTooLargeException('The request body holds more than 3 bytes'),
        );
        expect(request.readableDidRead).toBe(false);
    });

    it('stops where the body passes the limit, and leaves the request open', async () => {
        const request = NodeServerRequestFixture.make('/', 'POST', {}, [
            Buffer.from('ab'),
            Buffer.from('cd'),
            Buffer.from('ef'),
        ]);

        await expect(RequestBodyFactory.fromNodeRequest(request, 3)).rejects.toThrow(HttpRequestBodyTooLargeException);
        expect(request.destroyed).toBe(false);
    });

    it('reports a client that breaks off', async () => {
        const error = Object.assign(new Error('aborted'), { code: 'ECONNRESET' });

        await expect(RequestBodyFactory.fromNodeRequest(failing(error), 3)).rejects.toThrow(
            HttpRequestIncompleteBodyException,
        );
    });

    it.each([new Error('Failure'), Object.assign(new Error('Failure'), { code: 'EIO' })])(
        'throws another error of the stream as it is',
        async (error) => {
            await expect(RequestBodyFactory.fromNodeRequest(failing(error), 3)).rejects.toBe(error);
        },
    );
});
