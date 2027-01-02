/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { MiddlewareFixture } from './Abstract/MiddlewareFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

/**
 * A middleware that never calls the next one, and gives a response of its own where a stage takes one.
 */
export class ShortCircuitMiddlewareFixture extends MiddlewareFixture {
    override requestReceived(): ResponseContract {
        return this.respond();
    }

    override throwableCaught(): ResponseContract {
        return this.respond();
    }

    override sendingResponse(): ResponseContract {
        return this.respond();
    }

    override responseSent(): void {
        this.record();
    }

    override routeMatched(): ResponseContract {
        return this.respond();
    }

    override routeNotMatched(): ResponseContract {
        return this.respond();
    }

    override routeDispatched(): ResponseContract {
        return this.respond();
    }

    /**
     * Record that the middleware ran, and get a new response.
     */
    protected respond(): ResponseContract {
        this.record();

        return new Response();
    }
}
