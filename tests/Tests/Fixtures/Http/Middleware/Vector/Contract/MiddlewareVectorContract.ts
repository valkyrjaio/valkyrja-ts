/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The middleware of a handler, as a middleware vector describes it.
 */
export interface MiddlewareVectorContract {
    /**
     * The ids of the middleware that the constructor takes.
     */
    readonly middleware: string[];

    /**
     * The ids of each later call to add middleware.
     */
    readonly added: string[][];
}
