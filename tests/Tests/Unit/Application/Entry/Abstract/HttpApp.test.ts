/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { HttpConfig } from '../../../../../../src/Valkyrja/Application/Data/HttpConfig.ts';
import { HttpApp } from '../../../../../../src/Valkyrja/Application/Entry/Abstract/HttpApp.ts';
import { HttpRequestIncompleteBodyException } from '../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { NodeServerRequestFixture } from '../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

describe('HttpApp', () => {
    const config = Object.assign(new HttpConfig(), { requestBodyLimit: 3 });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('receives a request with its body', async () => {
        const response = new NodeServerResponseFixture();

        const request = await HttpApp.receiveRequest(
            config,
            NodeServerRequestFixture.make('/', 'POST', {}, [Buffer.from('abc')]),
            response.asServerResponse(),
        );

        expect(request?.getBody().getContents()).toBe('abc');
        expect(response.ended).toBe(false);
    });

    it('answers 413 to a body above the limit, and ends the answer after the whole request', async () => {
        const response = new NodeServerResponseFixture();
        const nodeRequest = NodeServerRequestFixture.make('/', 'POST', { 'content-length': '4' }, [
            Buffer.from('abcd'),
        ]);

        const request = await HttpApp.receiveRequest(config, nodeRequest, response.asServerResponse());

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(413);
        expect(response.headers).toStrictEqual({ connection: 'close', 'content-length': '0' });
        expect(response.flushed).toBe(true);
        expect(response.ended).toBe(false);
        await vi.waitFor(() => {
            expect(response.ended).toBe(true);
        });
        expect(nodeRequest.readableEnded).toBe(true);
    });

    it('answers 400 to a request that is not valid', async () => {
        const response = new NodeServerResponseFixture();

        const request = await HttpApp.receiveRequest(
            config,
            NodeServerRequestFixture.make('/', 'GET', { host: 'a:99999' }),
            response.asServerResponse(),
        );

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(400);
        expect(response.ended).toBe(true);
    });

    it('sends no answer where the client breaks off', async () => {
        vi.spyOn(HttpApp, 'readBody').mockRejectedValue(new HttpRequestIncompleteBodyException('The client broke off'));
        const response = new NodeServerResponseFixture();

        const request = await HttpApp.receiveRequest(
            config,
            NodeServerRequestFixture.make(),
            response.asServerResponse(),
        );

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(0);
        expect(response.ended).toBe(false);
    });

    it('throws an error that is not about the request', async () => {
        const error = new Error('Failure');
        vi.spyOn(HttpApp, 'readBody').mockRejectedValue(error);

        await expect(
            HttpApp.receiveRequest(
                config,
                NodeServerRequestFixture.make(),
                new NodeServerResponseFixture().asServerResponse(),
            ),
        ).rejects.toThrow(error);
    });
});
