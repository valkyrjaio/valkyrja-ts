/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { createServer } from 'node:http';

import { WorkerApp } from '../Abstract/WorkerApp.ts';

import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { HttpConfigContract } from '../../Data/Contract/HttpConfigContract.ts';

export class NodeApp extends WorkerApp {
    static run(config: HttpConfigContract, port: number = 3000): void {
        const app = this.bootstrap(config);
        const data = app.getContainer().getData();

        const server = this.createServer((req, res) => {
            void this.handle(app, data, req, res);
        });

        this.listen(server, port);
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
