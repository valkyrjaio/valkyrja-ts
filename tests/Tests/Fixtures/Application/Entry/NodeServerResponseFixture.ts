/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ServerResponse } from 'node:http';

/**
 * Capturing native {@link ServerResponse} double that records what the entry point emitted.
 */
export class NodeServerResponseFixture {
    statusCode: number = 0;

    statusMessage: string = '';

    readonly headers: Record<string, string> = {};

    body: string = '';

    ended: boolean = false;

    flushed: boolean = false;

    setHeader(name: string, value: string): void {
        this.headers[name] = value;
    }

    writeHead(statusCode: number, headers: Record<string, string> = {}): void {
        this.statusCode = statusCode;
        Object.assign(this.headers, headers);
    }

    flushHeaders(): void {
        this.flushed = true;
    }

    end(body: Uint8Array = new Uint8Array()): void {
        this.body = Buffer.from(body).toString('utf8');
        this.ended = true;
    }

    /**
     * View this fixture as a native {@link ServerResponse} for the entry points.
     */
    asServerResponse(): ServerResponse {
        return this as unknown as ServerResponse;
    }
}
