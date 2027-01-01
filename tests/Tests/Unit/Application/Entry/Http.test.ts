/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { type IncomingMessage, Server, type ServerResponse } from 'node:http';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { Http } from '../../../../../src/Valkyrja/Application/Entry/Http.ts';
import { ServerRequest } from '../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { HttpServerServiceId } from '../../../../../src/Valkyrja/Http/Server/Constant/HttpServerServiceId.ts';
import { ThrowableServiceId } from '../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { NodeServerRequestFixture } from '../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { HttpConfigContract } from '../../../../../src/Valkyrja/Application/Data/Contract/HttpConfigContract.ts';

const nodeRequest = NodeServerRequestFixture.make();

afterEach(() => {
    vi.restoreAllMocks();
});

describe('Http', () => {
    it('getRequest builds a server request from a node request', () => {
        expect(Http.getRequest(nodeRequest)).toBeInstanceOf(ServerRequest);
    });

    it('run starts a server that handles incoming requests', () => {
        const requestHandler = { run: vi.fn() };
        const container = new Container();
        container.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
        const app = { getContainer: () => container, getDebugMode: () => false } as unknown as ApplicationContract;
        vi.spyOn(Http, 'start').mockReturnValue(app);

        // Double the runtime seams so no real socket is created or bound.
        let capturedHandler: ((request: IncomingMessage, response: ServerResponse) => void) | undefined;
        const server = new Server();
        const createServer = vi.spyOn(Http, 'createServer').mockImplementation((handler) => {
            capturedHandler = handler;

            return server;
        });
        const listen = vi.spyOn(Http, 'listen').mockImplementation(() => {});

        Http.run(new Config() as unknown as HttpConfigContract, 8080);

        expect(createServer).toHaveBeenCalledTimes(1);
        expect(listen).toHaveBeenCalledWith(server, 8080);

        // Drive the captured connection handler to cover the request callback.
        capturedHandler?.(nodeRequest, new NodeServerResponseFixture().asServerResponse());
        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('run defaults to port 3000 when none is given', () => {
        const container = new Container();
        container.setSingleton(HttpServerServiceId.RequestHandlerContract, { run: vi.fn() });
        const app = { getContainer: () => container, getDebugMode: () => false } as unknown as ApplicationContract;
        vi.spyOn(Http, 'start').mockReturnValue(app);
        vi.spyOn(Http, 'createServer').mockReturnValue(new Server());
        const listen = vi.spyOn(Http, 'listen').mockImplementation(() => {});

        Http.run(new Config() as unknown as HttpConfigContract);

        expect(listen).toHaveBeenCalledWith(expect.anything(), 3000);
    });

    it('handle bootstraps a fresh application and dispatches a single request', () => {
        const requestHandler = { run: vi.fn() };
        const container = new Container();
        container.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
        const app = { getContainer: () => container, getDebugMode: () => false } as unknown as ApplicationContract;
        vi.spyOn(Http, 'start').mockReturnValue(app);

        Http.handle(
            new Config() as unknown as HttpConfigContract,
            nodeRequest,
            new NodeServerResponseFixture().asServerResponse(),
        );

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('handle registers the throwable handler in debug mode', () => {
        const container = new Container();
        container.setSingleton(HttpServerServiceId.RequestHandlerContract, { run: vi.fn() });
        const app = { getContainer: () => container, getDebugMode: () => true } as unknown as ApplicationContract;
        vi.spyOn(Http, 'start').mockReturnValue(app);

        Http.handle(
            new Config() as unknown as HttpConfigContract,
            nodeRequest,
            new NodeServerResponseFixture().asServerResponse(),
        );

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('createServer creates a server that passes each request to the handler', () => {
        const handler = vi.fn();
        const response = new NodeServerResponseFixture().asServerResponse();

        Http.createServer(handler).emit('request', nodeRequest, response);

        expect(handler).toHaveBeenCalledExactlyOnceWith(nodeRequest, response);
    });

    it('listen binds the server to the given port', () => {
        const server = new Server();
        const listen = vi.spyOn(server, 'listen').mockReturnValue(server);

        Http.listen(server, 8080);

        expect(listen).toHaveBeenCalledExactlyOnceWith(8080);
    });

    it('answers 400 to a request with an invalid host and starts no application', () => {
        const start = vi.spyOn(Http, 'start');
        const response = new NodeServerResponseFixture();

        Http.handle(
            new Config() as unknown as HttpConfigContract,
            NodeServerRequestFixture.make('/', 'GET', { host: 'a:99999' }),
            response.asServerResponse(),
        );

        expect(start).not.toHaveBeenCalled();
        expect(response.statusCode).toBe(400);
        expect(response.headers).toStrictEqual({ connection: 'close' });
        expect(response.ended).toBe(true);
    });

    it('throws an error that is not about the request', () => {
        const error = new Error('Failure');
        vi.spyOn(Http, 'getRequest').mockImplementation(() => {
            throw error;
        });

        expect(() => {
            Http.handle(
                new Config() as unknown as HttpConfigContract,
                nodeRequest,
                new NodeServerResponseFixture().asServerResponse(),
            );
        }).toThrow(error);
    });
});
