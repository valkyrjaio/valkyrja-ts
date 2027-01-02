/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { connect } from 'node:net';

import { RequestHandler } from '../../../../../../src/Valkyrja/Http/Server/Handler/RequestHandler.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

/**
 * Sends a response from a Node server, and reads the head of it as the client receives it.
 */
export class SentResponseFixture {
    // Node adds these itself, so they say nothing about the response that the framework sends
    private static readonly NODE_HEADERS = ['connection', 'content-length', 'date', 'transfer-encoding'];

    /**
     * Get the status line of a sent response.
     */
    static async getStatusLine(response: ResponseContract): Promise<string | undefined> {
        return (await SentResponseFixture.send(response))[0];
    }

    /**
     * Get the header lines of a sent response, without the headers that Node adds.
     */
    static async getHeaderLines(response: ResponseContract): Promise<string[]> {
        const [, ...lines] = await SentResponseFixture.send(response);

        return lines.filter(
            (line) => !SentResponseFixture.NODE_HEADERS.includes(line.split(':', 1)[0]?.toLowerCase() ?? ''),
        );
    }

    /**
     * Send a response, and get each line of its head.
     */
    private static async send(response: ResponseContract): Promise<string[]> {
        // The server calls back outside of this method, so a throwable of the operation has to be carried over
        const failures: unknown[] = [];
        const server = createServer((_request, nodeResponse) => {
            try {
                new RequestHandler().send(response, nodeResponse);
            } catch (throwable) {
                failures.push(throwable);
                nodeResponse.destroy();
            }
        }).listen(0, '127.0.0.1');

        try {
            await once(server, 'listening');

            const socket = connect((server.address() as AddressInfo).port, '127.0.0.1');
            let text = '';

            socket.setEncoding('latin1').on('data', (data: string) => {
                text += data;
            });
            socket.write('GET / HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n');
            await once(socket, 'close');

            if (failures.length > 0) {
                throw failures[0];
            }

            return text.split('\r\n\r\n', 1)[0]?.split('\r\n') ?? [];
        } finally {
            server.close();
            server.closeAllConnections();
        }
    }
}
