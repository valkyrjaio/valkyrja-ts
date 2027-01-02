/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Readable } from 'node:stream';

import { describe, expect, it } from 'vitest';

import { ParsedRequestBody } from '../../../../../../../src/Valkyrja/Http/Message/Request/Data/ParsedRequestBody.ts';
import { RequestBodyFactory } from '../../../../../../../src/Valkyrja/Http/Message/Request/Factory/RequestBodyFactory.ts';
import { HttpRequestBodyTooLargeException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestInvalidFormBodyException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestInvalidFormBodyException.ts';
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

const MULTIPART = 'multipart/form-data; boundary=b';

const part = (disposition: string, content: string | Uint8Array, headers: string = ''): Buffer =>
    Buffer.concat([
        Buffer.from(`--b\r\nContent-Disposition: form-data; ${disposition}\r\n${headers}\r\n`),
        Buffer.from(content),
        Buffer.from('\r\n'),
    ]);

const multipart = (...parts: Buffer[]): Buffer => Buffer.concat([...parts, Buffer.from('--b--\r\n')]);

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

    it.each(['application/x-www-form-urlencoded', 'Application/X-WWW-Form-Urlencoded; charset=UTF-8'])(
        'reads the form of %s',
        async (contentType) => {
            const parsed = await RequestBodyFactory.getParsed(contentType, Buffer.from('a=1&a=%C3%A9+b&c[0]=&d'));

            expect(parsed.parsedBody).toStrictEqual({ a: ['1', 'é b'], 'c[0]': [''], d: [''] });
            expect(parsed.files).toStrictEqual({});
        },
    );

    it('reads each value of a name in a multipart body', async () => {
        const body = multipart(part('name="a[0]"', 'é'), part('name="b"', ''), part('name="a[0]"', '2'));

        const parsed = await RequestBodyFactory.getParsed(MULTIPART, body);

        expect(parsed.parsedBody).toStrictEqual({ 'a[0]': ['é', '2'], b: [''] });
        expect(parsed.files).toStrictEqual({});
    });

    it('reads each file of a name as the same bytes, also where they are not valid UTF-8', async () => {
        const bytes = new Uint8Array([0x89, 0x50, 0xff, 0x00, 0x0d, 0x0a]);
        const body = multipart(
            part('name="docs[]"; filename="é.png"', bytes, 'Content-Type: image/png\r\n'),
            part('name="docs[]"; filename="empty.txt"', ''),
        );

        const parsed = await RequestBodyFactory.getParsed(MULTIPART, body);
        const [image, empty] = parsed.files['docs[]'] ?? [];

        expect(parsed.parsedBody).toStrictEqual({});
        expect(image?.getStream().getBytes()).toStrictEqual(bytes);
        expect(image?.getSize()).toBe(6);
        expect(image?.getClientFilename()).toBe('é.png');
        expect(image?.getClientMediaType()).toBe('image/png');
        expect(empty?.getSize()).toBe(0);
        expect(empty?.getClientFilename()).toBe('empty.txt');
    });

    it('gives no file for a file input that is empty', async () => {
        const body = multipart(part('name="a"; filename=""', '', 'Content-Type: application/octet-stream\r\n'));

        await expect(RequestBodyFactory.getParsed(MULTIPART, body)).resolves.toStrictEqual(new ParsedRequestBody());
    });

    it('keeps a file that has bytes and no name', async () => {
        const parsed = await RequestBodyFactory.getParsed(MULTIPART, multipart(part('name="a"; filename=""', 'x')));

        expect(parsed.files['a']).toHaveLength(1);
    });

    it('reads a multipart body with a space before the parameters of its media type', async () => {
        const parsed = await RequestBodyFactory.getParsed(
            'multipart/form-data ; boundary=b',
            multipart(part('name="a"', '1')),
        );

        expect(parsed.parsedBody).toStrictEqual({ a: ['1'] });
    });

    it('reads a part whose parameters have no quotes', async () => {
        const disposition = "name=file; filename=photo.png; filename*=utf-8''photo.png";
        const parsed = await RequestBodyFactory.getParsed(MULTIPART, multipart(part(disposition, '1')));

        expect(parsed.files['file']?.map((file) => file.getClientFilename())).toStrictEqual(['photo.png']);
    });

    it.each([
        ['another media type', 'text/plain', 'a=1'],
        ['no media type', '', 'a=1'],
        ['a media type that only holds the name of a form', 'text/plain; note=multipart/form-data', 'a=1'],
        ['no body', MULTIPART, ''],
    ])('reads no form from %s', async (_name, contentType, body) => {
        const parsed = await RequestBodyFactory.getParsed(contentType, Buffer.from(body));

        expect(parsed).toStrictEqual(new ParsedRequestBody());
    });

    it.each([
        ['has no boundary in the media type', 'multipart/form-data', multipart(part('name="a"', '1'))],
        ['has no end', MULTIPART, part('name="a"', '1')],
        ['holds no part', MULTIPART, Buffer.from('a=1')],
    ])('throws for a multipart body that %s', async (_name, contentType, body) => {
        await expect(RequestBodyFactory.getParsed(contentType, body)).rejects.toThrow(
            new HttpRequestInvalidFormBodyException('The request body is not a valid form'),
        );
    });
});
