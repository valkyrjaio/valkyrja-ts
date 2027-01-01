/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';

import { HttpApp } from './Abstract/HttpApp.ts';
import { HttpServerServiceId } from '../../Http/Server/Constant/HttpServerServiceId.ts';

import type { HttpConfigContract } from '../Data/Contract/HttpConfigContract.ts';
import type { RequestHandlerContract } from '../../Http/Server/Handler/Contract/RequestHandlerContract.ts';

export class Http extends HttpApp {
    static run(config: HttpConfigContract, port: number = 3000): void {
        const server = this.createServer((req, res) => {
            void this.handle(config, req, res);
        });

        this.listen(server, port);
    }

    static async handle(
        config: HttpConfigContract,
        nodeRequest: IncomingMessage,
        nodeResponse: ServerResponse,
    ): Promise<void> {
        const request = await this.receiveRequest(config, nodeRequest, nodeResponse);

        if (request === undefined) {
            return;
        }

        const app = this.start(config);
        const container = app.getContainer();

        this.bootstrapThrowableHandler(app, container);

        const handler = container.getSingleton<RequestHandlerContract>(HttpServerServiceId.RequestHandlerContract);

        handler.run(request, nodeResponse);
    }

    /**
     * Create the native HTTP server.
     *
     * Overridable runtime seam wrapping Node's socket-creating `createServer`, so
     * tests can substitute a double without opening a real socket.
     */
    static createServer(handler: (request: IncomingMessage, response: ServerResponse) => void): Server {
        return createServer(handler);
    }

    /**
     * Bind the server to the given port.
     *
     * Overridable runtime seam wrapping Node's socket-binding `listen`, so tests
     * can substitute a double without binding a real port.
     */
    static listen(server: Server, port: number): void {
        server.listen(port);
    }
}
