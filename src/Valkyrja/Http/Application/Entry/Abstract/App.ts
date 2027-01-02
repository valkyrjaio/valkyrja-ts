/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { finished } from 'node:stream';

import { App as AbstractApp } from '../../../../Application/Entry/Abstract/App.ts';
import { StatusCode } from '../../../Message/Enum/StatusCode.ts';
import { RequestBodyFactory } from '../../../Message/Request/Factory/RequestBodyFactory.ts';
import { RequestFactory } from '../../../Message/Request/Factory/RequestFactory.ts';
import { HttpRequestBodyTooLargeException } from '../../../Message/Request/Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestIncompleteBodyException } from '../../../Message/Request/Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { HttpInvalidArgumentException } from '../../../Throwable/Exception/Abstract/HttpInvalidArgumentException.ts';
import { HttpApplicationServiceId } from '../../Constant/HttpApplicationServiceId.ts';
import { HttpConfigContract } from '../../Data/Contract/HttpConfigContract.ts';
import { ApplicationContract as HttpApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';
import { Valkyrja } from '../../Kernel/Valkyrja.ts';

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ConfigContract } from '../../../../Application/Data/Contract/ConfigContract.ts';
import type { ApplicationContract } from '../../../../Application/Kernel/Contract/ApplicationContract.ts';
import type { ContainerContract } from '../../../../Container/Manager/Contract/ContainerContract.ts';
import type { ServerRequestContract } from '../../../Message/Request/Contract/ServerRequestContract.ts';
import type { ParsedRequestBody } from '../../../Message/Request/Data/ParsedRequestBody.ts';

export abstract class App extends AbstractApp {
    static getApplication(container: ContainerContract, config: ConfigContract): HttpApplicationContract {
        return new Valkyrja(container, config);
    }

    static override bindConfig(config: ConfigContract, container: ContainerContract): void {
        super.bindConfig(config, container);

        if (HttpConfigContract.instanceOf(config)) {
            container.setSingleton(HttpApplicationServiceId.HttpConfigContract, config);
        }
    }

    static override bindApplication(app: ApplicationContract, container: ContainerContract): void {
        super.bindApplication(app, container);

        if (HttpApplicationContract.instanceOf(app)) {
            container.setSingleton(HttpApplicationServiceId.ApplicationContract, app);
        }
    }

    /**
     * Receive a whole request, or answer a node request that no request can be built from.
     */
    static async receiveRequest(
        config: HttpConfigContract,
        nodeRequest: IncomingMessage,
        nodeResponse: ServerResponse,
    ): Promise<ServerRequestContract | undefined> {
        try {
            const body = await this.readBody(config, nodeRequest);

            return this.getRequest(nodeRequest, body, await this.getParsedBody(nodeRequest, body));
        } catch (error) {
            if (error instanceof HttpRequestIncompleteBodyException) {
                return undefined;
            }

            if (error instanceof HttpRequestBodyTooLargeException) {
                this.handleTooLargeRequest(nodeRequest, nodeResponse);

                return undefined;
            }

            if (error instanceof HttpInvalidArgumentException) {
                this.handleInvalidRequest(nodeResponse);

                return undefined;
            }

            throw error;
        }
    }

    /**
     * Read the bytes of the body of a node request.
     */
    static async readBody(config: HttpConfigContract, nodeRequest: IncomingMessage): Promise<Uint8Array> {
        return RequestBodyFactory.fromNodeRequest(nodeRequest, config.requestBodyLimit);
    }

    /**
     * Get the form and the files of the body of a node request.
     */
    static async getParsedBody(nodeRequest: IncomingMessage, body: Uint8Array): Promise<ParsedRequestBody> {
        return RequestBodyFactory.getParsed(nodeRequest.headers['content-type'] ?? '', body);
    }

    static getRequest(
        nodeRequest: IncomingMessage,
        body?: Uint8Array,
        parsedBody?: ParsedRequestBody,
    ): ServerRequestContract {
        return RequestFactory.fromNodeRequest(nodeRequest, body, parsedBody);
    }

    /**
     * Handle a node request that is not a valid request.
     */
    static handleInvalidRequest(nodeResponse: ServerResponse): void {
        nodeResponse.writeHead(StatusCode.BAD_REQUEST, { connection: 'close' });
        nodeResponse.end();
    }

    /**
     * Handle a node request whose body is larger than the limit.
     */
    static handleTooLargeRequest(nodeRequest: IncomingMessage, nodeResponse: ServerResponse): void {
        nodeResponse.writeHead(StatusCode.CONTENT_TOO_LARGE, { connection: 'close', 'content-length': '0' });
        nodeResponse.flushHeaders();

        // A client that is still sending can miss the answer on a closed connection, so discard the rest first.
        // The request timeout of the server ends a body that has no end.
        finished(nodeRequest, () => {
            nodeResponse.end();
        });
        nodeRequest.resume();
    }
}
