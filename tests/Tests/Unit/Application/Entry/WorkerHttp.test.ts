/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { type IncomingMessage, Server, type ServerResponse } from 'node:http';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationServiceId } from '../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { HttpConfig } from '../../../../../src/Valkyrja/Application/Data/HttpConfig.ts';
import { WorkerHttp } from '../../../../../src/Valkyrja/Application/Entry/WorkerHttp.ts';
import { ChildApplication } from '../../../../../src/Valkyrja/Application/Kernel/ChildApplication.ts';
import { Valkyrja } from '../../../../../src/Valkyrja/Application/Kernel/Valkyrja.ts';
import { ContainerServiceId } from '../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { ContainerData } from '../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { ThrowableServiceId } from '../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ServerRequest } from '../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { RouteCollection } from '../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { HttpServerServiceId } from '../../../../../src/Valkyrja/Http/Server/Constant/HttpServerServiceId.ts';
import { NodeServerRequestFixture } from '../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { HttpConfigContract } from '../../../../../src/Valkyrja/Application/Data/Contract/HttpConfigContract.ts';

let nodeRequest: IncomingMessage;
const nodeResponse = new NodeServerResponseFixture().asServerResponse();

describe('WorkerHttp', () => {
    let parentContainer: Container;
    let app: Valkyrja;
    let requestHandler: { run: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        nodeRequest = NodeServerRequestFixture.make();
        parentContainer = new Container();
        app = new Valkyrja(parentContainer, new Config());
        requestHandler = { run: vi.fn() };
        parentContainer.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
        parentContainer.setSingleton(ApplicationServiceId.HttpConfigContract, new HttpConfig());
        parentContainer.setSingleton(HttpRoutingServiceId.RouteCollectionContract, new RouteCollection());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('run bootstraps once and starts a server that dispatches to child scopes', () => {
        const bootstrapped = {
            getContainer: () => ({ getData: () => new ContainerData() }),
        } as unknown as ApplicationContract;
        vi.spyOn(WorkerHttp, 'bootstrap').mockReturnValue(bootstrapped);
        const handleSpy = vi.spyOn(WorkerHttp, 'handle').mockResolvedValue();

        // Double the runtime seams so no real socket is created or bound.
        let capturedHandler: ((request: IncomingMessage, response: ServerResponse) => void) | undefined;
        const server = new Server();
        const createServer = vi.spyOn(WorkerHttp, 'createServer').mockImplementation((handler) => {
            capturedHandler = handler;

            return server;
        });
        const listen = vi.spyOn(WorkerHttp, 'listen').mockImplementation(() => {});

        WorkerHttp.run(new Config() as unknown as HttpConfigContract, 8080);

        expect(createServer).toHaveBeenCalledTimes(1);
        expect(listen).toHaveBeenCalledWith(server, 8080);

        // Drive the captured connection handler to cover the request callback.
        capturedHandler?.(nodeRequest, nodeResponse);
        expect(handleSpy).toHaveBeenCalledTimes(1);
    });

    it('run defaults to port 3000 when none is given', () => {
        const bootstrapped = {
            getContainer: () => ({ getData: () => new ContainerData() }),
        } as unknown as ApplicationContract;
        vi.spyOn(WorkerHttp, 'bootstrap').mockReturnValue(bootstrapped);
        vi.spyOn(WorkerHttp, 'handle').mockResolvedValue();
        vi.spyOn(WorkerHttp, 'createServer').mockReturnValue(new Server());
        const listen = vi.spyOn(WorkerHttp, 'listen').mockImplementation(() => {});

        WorkerHttp.run(new Config() as unknown as HttpConfigContract);

        expect(listen).toHaveBeenCalledWith(expect.anything(), 3000);
    });

    it('getChildContainer creates a ChildContainer from the parent container', () => {
        expect(WorkerHttp.getChildContainer(app, new ContainerData())).toBeInstanceOf(ChildContainer);
    });

    it('getChildApplication creates a ChildApplication', () => {
        expect(WorkerHttp.getChildApplication(app, new Container())).toBeInstanceOf(ChildApplication);
    });

    it('bootstrapChildContainer registers the application and container singletons', () => {
        const childContainer = new ChildContainer(parentContainer, new ContainerData());
        const childApp = WorkerHttp.getChildApplication(app, childContainer);

        WorkerHttp.bootstrapChildContainer(childApp, childContainer);

        expect(childContainer.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(childApp);
        expect(childContainer.getSingleton(ContainerServiceId.Contract)).toBe(childContainer);
    });

    it('getRequest builds a server request from a node request', () => {
        expect(WorkerHttp.getRequest(nodeRequest)).toBeInstanceOf(ServerRequest);
    });

    it('handleRequest runs the request handler from the container', () => {
        const childContainer = new ChildContainer(parentContainer, new ContainerData());

        WorkerHttp.handleRequest(childContainer, WorkerHttp.getRequest(nodeRequest), nodeResponse);

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('handle builds the child scope and dispatches the request', async () => {
        await WorkerHttp.handle(app, new ContainerData(), nodeRequest, nodeResponse);

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('handle gives the request handler the child scope of the request', async () => {
        const parent = new Container();
        const parentApp = new Valkyrja(parent, new Config());
        parent.setSingleton(ApplicationServiceId.HttpConfigContract, new HttpConfig());
        parent.setSingleton(ContainerServiceId.Contract, parent);
        parent.setSingleton(ApplicationServiceId.ApplicationContract, parentApp);

        // A provider reads the scope while it publishes the handler, so the scope has to exist before.
        const scope: { container?: object; application?: object; self?: object } = {};
        const data = new ContainerData({
            deferredCallback: {
                [HttpServerServiceId.RequestHandlerContract]: (container: ContainerContract): void => {
                    scope.self = container;
                    scope.container = container.getSingleton(ContainerServiceId.Contract);
                    scope.application = container.getSingleton(ApplicationServiceId.ApplicationContract);
                    container.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
                },
            },
        });

        await WorkerHttp.handle(parentApp, data, nodeRequest, nodeResponse);

        expect(scope.self).toBeInstanceOf(ChildContainer);
        expect(scope.container).toBe(scope.self);
        expect(scope.application).toBeInstanceOf(ChildApplication);
    });

    it('createServer creates a server that passes each request to the handler', () => {
        const handler = vi.fn();

        WorkerHttp.createServer(handler).emit('request', nodeRequest, nodeResponse);

        expect(handler).toHaveBeenCalledExactlyOnceWith(nodeRequest, nodeResponse);
    });

    it('listen binds the server to the given port', () => {
        const server = new Server();
        const listen = vi.spyOn(server, 'listen').mockReturnValue(server);

        WorkerHttp.listen(server, 8080);

        expect(listen).toHaveBeenCalledExactlyOnceWith(8080);
    });

    it('bootstrap resolves the route collection in the parent, before the first request', () => {
        const container = new Container();
        const getCollection = vi.fn(() => new RouteCollection());
        container.bindSingleton(HttpRoutingServiceId.RouteCollectionContract, getCollection);
        vi.spyOn(WorkerHttp, 'start').mockReturnValue(new Valkyrja(container, new Config()));

        WorkerHttp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(getCollection).toHaveBeenCalledTimes(1);
    });

    it('bootstrap registers the throwable handler in debug mode', () => {
        vi.spyOn(WorkerHttp, 'start').mockReturnValue(app);
        vi.spyOn(app, 'getDebugMode').mockReturnValue(true);

        WorkerHttp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(parentContainer.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('bootstrap starts the application and warms parent services', () => {
        vi.spyOn(WorkerHttp, 'start').mockReturnValue(app);

        const result = WorkerHttp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(result).toBe(app);
    });

    it('answers 400 to a request with an invalid host', async () => {
        const response = new NodeServerResponseFixture();

        await WorkerHttp.handle(
            app,
            new ContainerData(),
            NodeServerRequestFixture.make('/', 'GET', { host: 'a:99999' }),
            response.asServerResponse(),
        );

        expect(response.statusCode).toBe(400);
        expect(response.headers).toStrictEqual({ connection: 'close' });
        expect(response.ended).toBe(true);
    });

    it('throws an error that is not about the request', async () => {
        const error = new Error('Failure');
        vi.spyOn(WorkerHttp, 'getRequest').mockImplementation(() => {
            throw error;
        });

        await expect(
            WorkerHttp.handle(
                app,
                new ContainerData(),
                nodeRequest,
                new NodeServerResponseFixture().asServerResponse(),
            ),
        ).rejects.toThrow(error);
    });
});
