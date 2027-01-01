/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { IncomingMessage } from 'node:http';

import { HttpRequestBodyTooLargeException } from '../Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestIncompleteBodyException } from '../Throwable/Exception/HttpRequestIncompleteBodyException.ts';

export abstract class RequestBodyFactory {
    /**
     * Read the bytes of the body of a node request.
     *
     * @throws HttpRequestBodyTooLargeException when the body holds more bytes than the limit
     * @throws HttpRequestIncompleteBodyException when the client breaks off
     */
    static async fromNodeRequest(req: IncomingMessage, limit: number): Promise<Uint8Array> {
        if (Number(req.headers['content-length'] ?? 0) > limit) {
            throw this.getTooLargeException(limit);
        }

        const chunks: Buffer[] = [];
        let size = 0;

        try {
            // A destroyed request closes its socket, and no response can leave then
            for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
                size += chunk.length;

                if (size > limit) {
                    throw this.getTooLargeException(limit);
                }

                chunks.push(chunk);
            }
        } catch (error) {
            if (error instanceof Error && 'code' in error && error.code === 'ECONNRESET') {
                throw new HttpRequestIncompleteBodyException('The client broke off', { cause: error });
            }

            throw error;
        }

        return Buffer.concat(chunks, size);
    }

    protected static getTooLargeException(limit: number): HttpRequestBodyTooLargeException {
        return new HttpRequestBodyTooLargeException(`The request body holds more than ${String(limit)} bytes`);
    }
}
