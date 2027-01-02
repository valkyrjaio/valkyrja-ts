/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ParameterVectorContract } from './ParameterVectorContract.ts';

export interface RouteVectorContract {
    readonly path: string;
    readonly name: string;

    /**
     * The pattern of a dynamic route.
     */
    readonly regex?: string;

    /**
     * The parameters of a dynamic route.
     */
    readonly parameters?: ParameterVectorContract[];

    /**
     * The values of the request methods.
     */
    readonly methods?: string[];

    /**
     * The id of the request struct.
     */
    readonly requestStruct?: string;

    /**
     * The id of the response struct.
     */
    readonly responseStruct?: string;

    readonly routeMatchedMiddleware?: string[];
    readonly routeDispatchedMiddleware?: string[];
    readonly throwableCaughtMiddleware?: string[];
    readonly sendingResponseMiddleware?: string[];
    readonly responseSentMiddleware?: string[];
}
