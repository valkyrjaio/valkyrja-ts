/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { once } from 'node:events';
import { connect, type AddressInfo } from 'node:net';
import type { Server } from 'node:http';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { HttpConfig } from '../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';
import { App } from '../../../../../../src/Valkyrja/Http/Application/Entry/App.ts';
import { NodeApp } from '../../../../../../src/Valkyrja/Http/Application/Entry/Node/NodeApp.ts';
import { HttpApplicationComponentProvider } from '../../../../../../src/Valkyrja/Http/Application/Provider/HttpApplicationComponentProvider.ts';
import { RequestFactory } from '../../../../../../src/Valkyrja/Http/Message/Request/Factory/RequestFactory.ts';
import { HttpServerServiceId } from '../../../../../../src/Valkyrja/Http/Server/Constant/HttpServerServiceId.ts';

import type { HttpConfigContract } from '../../../../../../src/Valkyrja/Http/Application/Data/Contract/HttpConfigContract.ts';
import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ServerResponse } from 'node:http';

const LIMIT = 1024;

/** A request handler that answers with the bytes of the request body. */
const echo = {
    run(request: ServerRequestContract, nodeResponse: ServerResponse): void {
        nodeResponse.end(request.getBody().getBytes());
    },
};

const config = (): HttpConfig =>
    Object.assign(
        new HttpConfig(
            'App',
            process.cwd(),
            '1.0.0',
            'production',
            true,
            'UTC',
            'some_secret_app_key',
            'App/Provider/Data',
            'App/Provider/Data',
            [new HttpApplicationComponentProvider()],
            [
                (app: ApplicationContract): void => {
                    app.getContainer().setSingleton(HttpServerServiceId.RequestHandlerContract, echo);
                },
            ],
        ),
        { requestBodyLimit: LIMIT },
    );

const chunked = (...parts: Uint8Array[]): ReadableStream<Uint8Array> =>
    new ReadableStream({
        start(controller): void {
            for (const part of parts) {
                controller.enqueue(part);
            }

            controller.close();
        },
    });

describe.each([
    ['App', App],
    ['NodeApp', NodeApp],
])('the request body of %s', (_name, entry) => {
    let server: Server | undefined;

    const serve = async (own: HttpConfigContract = config()): Promise<number> => {
        vi.spyOn(entry, 'listen').mockImplementation((created) => {
            server = created.listen(0, '127.0.0.1');
        });

        entry.run(own);
        await once(server as Server, 'listening');

        return ((server as Server).address() as AddressInfo).port;
    };

    const post = async (
        port: number,
        body: RequestInit['body'],
        headers: Record<string, string> = {},
    ): Promise<Response> =>
        fetch(`http://127.0.0.1:${String(port)}/`, { method: 'POST', body, headers, duplex: 'half' } as RequestInit);

    afterEach(() => {
        server?.closeAllConnections();
        server?.close();
        vi.restoreAllMocks();
    });

    it('reaches the application as the same bytes, also where they are not valid UTF-8', async () => {
        const port = await serve();
        const bytes = new Uint8Array([0xff, 0x00, 0xc3, 0x28]);

        const response = await post(port, bytes);

        expect(new Uint8Array(await response.arrayBuffer())).toStrictEqual(bytes);
    });

    it('keeps the bodies of two requests at once apart', async () => {
        const port = await serve();

        const bodies = await Promise.all(['first', 'second'].map(async (text) => (await post(port, text)).text()));

        expect(bodies).toStrictEqual(['first', 'second']);
    });

    it('reaches the application as a form and a file', async () => {
        const run = vi.spyOn(echo, 'run');
        const port = await serve();
        const bytes = new Uint8Array([0xff, 0x00, 0x0d, 0x0a, 0xc3]);
        const form = new FormData();
        form.append('tag', 'a');
        form.append('tag', 'b');
        form.append('photo', new File([bytes], 'photo.png', { type: 'image/png' }));

        await post(port, form);
        const request = run.mock.calls[0]?.[0];

        expect(request?.getParsedBody().getValues('tag')).toStrictEqual(['a', 'b']);
        expect(request?.getUploadedFiles().get('photo').getStream().getBytes()).toStrictEqual(bytes);
    });

    it('answers 400 to a multipart body with no boundary', async () => {
        const run = vi.spyOn(echo, 'run');
        const port = await serve();

        const response = await post(port, 'a', { 'content-type': 'multipart/form-data' });

        expect(response.status).toBe(400);
        expect(run).not.toHaveBeenCalled();
    });

    it('accepts a body as large as the limit', async () => {
        const port = await serve();

        const response = await post(port, new Uint8Array(LIMIT));

        expect(response.status).toBe(200);
        expect((await response.arrayBuffer()).byteLength).toBe(LIMIT);
    });

    it('answers 413 to a larger body with a content length', async () => {
        const port = await serve();

        // Larger than the buffers of a socket, so the client is still sending when the answer leaves
        const response = await post(port, new Uint8Array(16 * 1024 * 1024));

        expect(response.status).toBe(413);
        expect(await response.text()).toBe('');
    });

    it('answers 413 to a larger body without a content length', async () => {
        const port = await serve();
        const part = new Uint8Array(1024 * 1024);

        const response = await post(port, chunked(...Array.from({ length: 16 }, () => part)));

        expect(response.status).toBe(413);
    });

    it('reads the whole larger body before it closes the connection', async () => {
        const port = await serve();
        const length = 16 * 1024 * 1024;
        const socket = connect(port, '127.0.0.1');
        let answer = '';

        socket.setEncoding('latin1').on('data', (text: string) => (answer += text));
        socket.write(`POST / HTTP/1.1\r\nhost: localhost\r\ncontent-length: ${String(length)}\r\n\r\n`);
        socket.write(new Uint8Array(LIMIT + 1));
        // The answer arrives while the client is still sending
        await vi.waitFor(() => {
            expect(answer).toMatch(/^HTTP\/1\.1 413 /);
        });
        expect(answer.toLowerCase()).toContain('\r\nconnection: close\r\n');
        expect(answer.toLowerCase()).toContain('\r\ncontent-length: 0\r\n');
        expect(socket.readableEnded).toBe(false);

        socket.write(new Uint8Array(length - LIMIT - 1));
        // The server closes the connection only after the whole body
        await once(socket, 'end');
    });

    it('answers 400 to a body that the request cannot be built from', async () => {
        vi.spyOn(entry, 'getRequest').mockImplementation((nodeRequest, body) =>
            RequestFactory.jsonFromNodeRequest(nodeRequest, body),
        );
        const port = await serve();

        const response = await post(port, '{', { 'content-type': 'application/json' });

        expect(response.status).toBe(400);
    });

    it('reads the limit of a config that has no id', async () => {
        const { ...own } = config();
        const port = await serve(own);

        const response = await post(port, new Uint8Array(LIMIT + 1));

        expect(response.status).toBe(413);
    });

    it('sends no answer and runs no application where the client breaks off', async () => {
        const run = vi.spyOn(echo, 'run');
        const answers = [vi.spyOn(entry, 'handleInvalidRequest'), vi.spyOn(entry, 'handleTooLargeRequest')];
        const getRequest = vi.spyOn(entry, 'getRequest');
        const receiveRequest = vi.spyOn(entry, 'receiveRequest');
        const port = await serve();
        const socket = connect(port, '127.0.0.1');

        socket.write('POST / HTTP/1.1\r\nhost: localhost\r\ncontent-length: 10\r\n\r\nabc');
        await vi.waitFor(() => {
            expect(receiveRequest).toHaveBeenCalledTimes(1);
        });
        socket.destroy();

        await expect(receiveRequest.mock.results[0]?.value).resolves.toBeUndefined();
        expect(getRequest).not.toHaveBeenCalled();

        for (const answer of answers) {
            expect(answer).not.toHaveBeenCalled();
        }

        expect(run).not.toHaveBeenCalled();
    });
});
