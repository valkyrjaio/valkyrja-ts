/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { finished } from 'node:stream';

import type { IncomingMessage, ServerResponse } from 'node:http';

import { App } from './App.ts';
import { StatusCode } from '../../../Http/Message/Enum/StatusCode.ts';
import { RequestBodyFactory } from '../../../Http/Message/Request/Factory/RequestBodyFactory.ts';
import { RequestFactory } from '../../../Http/Message/Request/Factory/RequestFactory.ts';
import { HttpRequestBodyTooLargeException } from '../../../Http/Message/Request/Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestIncompleteBodyException } from '../../../Http/Message/Request/Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { HttpInvalidArgumentException } from '../../../Http/Throwable/Exception/Abstract/HttpInvalidArgumentException.ts';

import type { HttpConfigContract } from '../../Data/Contract/HttpConfigContract.ts';
import type { ServerRequestContract } from '../../../Http/Message/Request/Contract/ServerRequestContract.ts';

export abstract class HttpApp extends App {
    /**
     * Receive a whole request, or answer a node request that no request can be built from.
     */
    static async receiveRequest(
        config: HttpConfigContract,
        nodeRequest: IncomingMessage,
        nodeResponse: ServerResponse,
    ): Promise<ServerRequestContract | undefined> {
        try {
            return this.getRequest(nodeRequest, await this.readBody(config, nodeRequest));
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

    static getRequest(nodeRequest: IncomingMessage, body?: Uint8Array): ServerRequestContract {
        return RequestFactory.fromNodeRequest(nodeRequest, body);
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
