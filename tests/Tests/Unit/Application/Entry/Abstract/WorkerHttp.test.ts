/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { type IncomingMessage, Server, type ServerResponse } from 'node:http';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { WorkerHttp } from '../../../../../../src/Valkyrja/Application/Entry/Abstract/WorkerHttp.ts';
import { HttpChildApplication } from '../../../../../../src/Valkyrja/Application/Kernel/HttpChildApplication.ts';
import { HttpValkyrja } from '../../../../../../src/Valkyrja/Application/Kernel/HttpValkyrja.ts';
import { ContainerServiceId } from '../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { ContainerData } from '../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ServerRequest } from '../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { HttpServerServiceId } from '../../../../../../src/Valkyrja/Http/Server/Constant/HttpServerServiceId.ts';
import { NodeServerRequestFixture } from '../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { HttpApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/HttpApplicationContract.ts';
import type { HttpConfigContract } from '../../../../../../src/Valkyrja/Application/Data/Contract/HttpConfigContract.ts';

const nodeRequest = NodeServerRequestFixture.make();
const nodeResponse = new NodeServerResponseFixture().asServerResponse();

describe('WorkerHttp', () => {
    let parentContainer: Container;
    let app: HttpValkyrja;
    let requestHandler: { run: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        parentContainer = new Container();
        app = new HttpValkyrja(parentContainer, new Config());
        requestHandler = { run: vi.fn() };
        parentContainer.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
        parentContainer.setSingleton(HttpRoutingServiceId.RouteCollectionContract, new RouteCollection());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('run bootstraps once and starts a server that dispatches to child scopes', () => {
        const bootstrapped = {
            getContainer: () => ({ getData: () => new ContainerData() }),
        } as unknown as HttpApplicationContract;
        vi.spyOn(WorkerHttp, 'bootstrap').mockReturnValue(bootstrapped);
        const handleSpy = vi.spyOn(WorkerHttp, 'handle').mockImplementation(() => {});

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
        } as unknown as HttpApplicationContract;
        vi.spyOn(WorkerHttp, 'bootstrap').mockReturnValue(bootstrapped);
        vi.spyOn(WorkerHttp, 'handle').mockImplementation(() => {});
        vi.spyOn(WorkerHttp, 'createServer').mockReturnValue(new Server());
        const listen = vi.spyOn(WorkerHttp, 'listen').mockImplementation(() => {});

        WorkerHttp.run(new Config() as unknown as HttpConfigContract);

        expect(listen).toHaveBeenCalledWith(expect.anything(), 3000);
    });

    it('getChildContainer creates a ChildContainer from the parent container', () => {
        expect(WorkerHttp.getChildContainer(app, new ContainerData())).toBeInstanceOf(ChildContainer);
    });

    it('getApplication creates an HttpValkyrja', () => {
        expect(WorkerHttp.getApplication(new Container(), new Config())).toBeInstanceOf(HttpValkyrja);
    });

    it('getChildApplication creates an HttpChildApplication', () => {
        expect(WorkerHttp.getChildApplication(app, new Container())).toBeInstanceOf(HttpChildApplication);
    });

    it('bootstrapChildContainer registers the child application, under both contracts, and the container', () => {
        const childContainer = new ChildContainer(parentContainer, new ContainerData());
        const childApp = WorkerHttp.getChildApplication(app, childContainer);

        WorkerHttp.bootstrapChildContainer(childApp, childContainer);

        expect(childContainer.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(childApp);
        expect(childContainer.getSingleton(ApplicationServiceId.HttpApplicationContract)).toBe(childApp);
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

    it('handle builds the child scope and dispatches the request', () => {
        WorkerHttp.handle(app, new ContainerData(), nodeRequest, nodeResponse);

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('bootstrapParentServices warms the route collection', () => {
        expect(() => {
            WorkerHttp.bootstrapParentServices(app);
        }).not.toThrow();
    });

    it('bootstrap starts the application and warms parent services', () => {
        vi.spyOn(WorkerHttp, 'start').mockReturnValue(app);

        const result = WorkerHttp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(result).toBe(app);
    });
});
