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
}
