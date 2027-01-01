/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { IncomingMessage } from 'node:http';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HttpApplicationServiceId } from '../../../../../../../src/Valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';
import { ApplicationServiceId } from '../../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { HttpConfig } from '../../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';
import { WorkerApp } from '../../../../../../../src/Valkyrja/Http/Application/Entry/Abstract/WorkerApp.ts';
import { ChildApplication } from '../../../../../../../src/Valkyrja/Http/Application/Kernel/ChildApplication.ts';
import { Valkyrja } from '../../../../../../../src/Valkyrja/Http/Application/Kernel/Valkyrja.ts';
import { ContainerServiceId } from '../../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { ContainerData } from '../../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { ThrowableServiceId } from '../../../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { RouteCollection } from '../../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { HttpServerServiceId } from '../../../../../../../src/Valkyrja/Http/Server/Constant/HttpServerServiceId.ts';
import { NodeServerRequestFixture } from '../../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { ContainerContract } from '../../../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { HttpConfigContract } from '../../../../../../../src/Valkyrja/Http/Application/Data/Contract/HttpConfigContract.ts';

let nodeRequest: IncomingMessage;
const nodeResponse = new NodeServerResponseFixture().asServerResponse();

describe('WorkerApp', () => {
    let parentContainer: Container;
    let app: Valkyrja;
    let requestHandler: { run: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        nodeRequest = NodeServerRequestFixture.make();
        parentContainer = new Container();
        app = new Valkyrja(parentContainer, new Config());
        requestHandler = { run: vi.fn() };
        parentContainer.setSingleton(HttpServerServiceId.RequestHandlerContract, requestHandler);
        parentContainer.setSingleton(HttpApplicationServiceId.HttpConfigContract, new HttpConfig());
        parentContainer.setSingleton(HttpRoutingServiceId.RouteCollectionContract, new RouteCollection());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('getChildContainer creates a ChildContainer from the parent container', () => {
        expect(WorkerApp.getChildContainer(app, new ContainerData())).toBeInstanceOf(ChildContainer);
    });

    it('getChildApplication creates a ChildApplication', () => {
        expect(WorkerApp.getChildApplication(app, new Container())).toBeInstanceOf(ChildApplication);
    });

    it('bootstrapChildContainer registers the application and container singletons', () => {
        const childContainer = new ChildContainer(parentContainer, new ContainerData());
        const childApp = WorkerApp.getChildApplication(app, childContainer);

        WorkerApp.bootstrapChildContainer(childApp, childContainer);

        expect(childContainer.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(childApp);
        expect(childContainer.getSingleton(HttpApplicationServiceId.ApplicationContract)).toBe(childApp);
        expect(childContainer.getSingleton(ContainerServiceId.Contract)).toBe(childContainer);
    });

    it('getRequest builds a server request from a node request', () => {
        expect(WorkerApp.getRequest(nodeRequest)).toBeInstanceOf(ServerRequest);
    });

    it('handleRequest runs the request handler from the container', () => {
        const childContainer = new ChildContainer(parentContainer, new ContainerData());

        WorkerApp.handleRequest(childContainer, WorkerApp.getRequest(nodeRequest), nodeResponse);

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('handle builds the child scope and dispatches the request', async () => {
        await WorkerApp.handle(app, new ContainerData(), nodeRequest, nodeResponse);

        expect(requestHandler.run).toHaveBeenCalledTimes(1);
    });

    it('handle gives the request handler the child scope of the request', async () => {
        const parent = new Container();
        const parentApp = new Valkyrja(parent, new Config());
        parent.setSingleton(HttpApplicationServiceId.HttpConfigContract, new HttpConfig());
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

        await WorkerApp.handle(parentApp, data, nodeRequest, nodeResponse);

        expect(scope.self).toBeInstanceOf(ChildContainer);
        expect(scope.container).toBe(scope.self);
        expect(scope.application).toBeInstanceOf(ChildApplication);
    });

    it('bootstrap resolves the route collection in the parent, before the first request', () => {
        const container = new Container();
        const getCollection = vi.fn(() => new RouteCollection());
        container.bindSingleton(HttpRoutingServiceId.RouteCollectionContract, getCollection);
        vi.spyOn(WorkerApp, 'start').mockReturnValue(new Valkyrja(container, new Config()));

        WorkerApp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(getCollection).toHaveBeenCalledTimes(1);
    });

    it('bootstrap registers the throwable handler in debug mode', () => {
        vi.spyOn(WorkerApp, 'start').mockReturnValue(app);
        vi.spyOn(app, 'getDebugMode').mockReturnValue(true);

        WorkerApp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(parentContainer.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('bootstrap starts the application and warms parent services', () => {
        vi.spyOn(WorkerApp, 'start').mockReturnValue(app);

        const result = WorkerApp.bootstrap(new Config() as unknown as HttpConfigContract);

        expect(result).toBe(app);
    });

    it('answers 400 to a request with an invalid host', async () => {
        const response = new NodeServerResponseFixture();

        await WorkerApp.handle(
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
        vi.spyOn(WorkerApp, 'getRequest').mockImplementation(() => {
            throw error;
        });

        await expect(
            WorkerApp.handle(app, new ContainerData(), nodeRequest, new NodeServerResponseFixture().asServerResponse()),
        ).rejects.toThrow(error);
    });
});
