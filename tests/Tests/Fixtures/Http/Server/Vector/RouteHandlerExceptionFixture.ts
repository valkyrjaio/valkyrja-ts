/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The throwable of a failed route handler, which a vector case expects and the harness must not take for its own.
 */
export class RouteHandlerExceptionFixture extends Error {
    constructor() {
        super('The handler failed');
        this.name = 'RouteHandlerExceptionFixture';
    }
}
