/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';

import { HttpChildApplication } from '../../Kernel/HttpChildApplication.ts';
import { ChildContainer } from '../../../Container/Manager/ChildContainer.ts';
import { ApplicationServiceId } from '../../Constant/ApplicationServiceId.ts';
import { ContainerServiceId } from '../../../Container/Constant/ContainerServiceId.ts';
import { HttpServerServiceId } from '../../../Http/Server/Constant/HttpServerServiceId.ts';
import { HttpRoutingServiceId } from '../../../Http/Routing/Constant/HttpRoutingServiceId.ts';
import { RequestFactory } from '../../../Http/Message/Request/Factory/RequestFactory.ts';
import { App } from './App.ts';
import { HttpValkyrja } from '../../Kernel/HttpValkyrja.ts';

import type { ConfigContract } from '../../Data/Contract/ConfigContract.ts';
import type { HttpApplicationContract } from '../../Kernel/Contract/HttpApplicationContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ContainerData } from '../../../Container/Data/ContainerData.ts';
import type { HttpConfigContract } from '../../Data/Contract/HttpConfigContract.ts';
import type { ServerRequestContract } from '../../../Http/Message/Request/Contract/ServerRequestContract.ts';
import type { RequestHandlerContract } from '../../../Http/Server/Handler/Contract/RequestHandlerContract.ts';
import type { RouteCollectionContract } from '../../../Http/Routing/Collection/Contract/RouteCollectionContract.ts';

export abstract class WorkerHttp extends App {
    static run(config: HttpConfigContract, port: number = 3000): void {
        const app = this.bootstrap(config);
        const data = app.getContainer().getData();

        const server = this.createServer((req, res) => {
            this.handle(app, data, req, res);
        });

        this.listen(server, port);
    }

    static getApplication(container: ContainerContract, config: ConfigContract): HttpApplicationContract {
        return new HttpValkyrja(container, config);
    }

    static bootstrap(config: HttpConfigContract): HttpApplicationContract {
        const app = this.start(config);
        const container = app.getContainer();

        this.bootstrapThrowableHandler(app, container);
        this.bootstrapParentServices(app);

        return app;
    }

    static handle(
        app: HttpApplicationContract,
        data: ContainerData,
        nodeRequest: IncomingMessage,
        nodeResponse: ServerResponse,
    ): void {
        const request = this.getRequest(nodeRequest);
        const childContainer = this.getChildContainer(app, data);
        const childApp = this.getChildApplication(app, childContainer);

        this.bootstrapChildContainer(childApp, childContainer);
        this.handleRequest(childContainer, request, nodeResponse);
    }

    static getChildApplication(app: HttpApplicationContract, container: ContainerContract): HttpApplicationContract {
        return new HttpChildApplication(app, container);
    }

    static getChildContainer(app: HttpApplicationContract, data: ContainerData): ContainerContract {
        return new ChildContainer(app.getContainer(), data);
    }

    static bootstrapChildContainer(app: HttpApplicationContract, container: ContainerContract): void {
        container.setSingleton(ApplicationServiceId.ApplicationContract, app);
        container.setSingleton(ApplicationServiceId.HttpApplicationContract, app);
        container.setSingleton(ContainerServiceId.Contract, container);
    }

    static handleRequest(
        container: ContainerContract,
        request: ServerRequestContract,
        nodeResponse: ServerResponse,
    ): void {
        const handler = container.getSingleton<RequestHandlerContract>(HttpServerServiceId.RequestHandlerContract);
        handler.run(request, nodeResponse);
    }

    static getRequest(nodeRequest: IncomingMessage): ServerRequestContract {
        return RequestFactory.fromNodeRequest(nodeRequest);
    }

    static bootstrapParentServices(app: HttpApplicationContract): void {
        app.getContainer().getSingleton<RouteCollectionContract>(HttpRoutingServiceId.RouteCollectionContract);
    }

    /**
     * Create the native HTTP server.
     *
     * Overridable runtime seam wrapping Node's socket-creating `createServer`, so
     * tests can substitute a double without opening a real socket. Ignored for
     * coverage because it is irreducible runtime I/O that only runs against a live
     * server.
     */
    /* v8 ignore start */
    static createServer(handler: (request: IncomingMessage, response: ServerResponse) => void): Server {
        return createServer(handler);
    }
    /* v8 ignore stop */

    /**
     * Bind the server to the given port.
     *
     * Overridable runtime seam wrapping Node's socket-binding `listen`, so tests
     * can substitute a double without binding a real port. Ignored for coverage
     * because it is irreducible runtime I/O that only runs against a live server.
     */
    /* v8 ignore start */
    static listen(server: Server, port: number): void {
        server.listen(port);
    }
    /* v8 ignore stop */
}
