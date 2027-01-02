/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ParameterContract } from './ParameterContract.ts';
import type { RouteContract } from './RouteContract.ts';

export interface DynamicRouteContract extends RouteContract {
    getRegex(): string;
    withRegex(regex: string): this;
    getParameters(): ParameterContract[];
    withParameters(...parameters: ParameterContract[]): this;
    withAddedParameters(...parameters: ParameterContract[]): this;

    /**
     * Get the parameter that has a name.
     *
     * @throws HttpRoutingInvalidRouteParameterException when the route has no parameter with the name
     */
    getParameter(name: string): ParameterContract;

    /**
     * Determine if the route has a parameter with a name.
     */
    hasParameter(name: string): boolean;
}

export namespace DynamicRouteContract {
    export function instanceOf(value: unknown): value is DynamicRouteContract {
        return typeof value === 'object' && value !== null && 'getParameters' in value;
    }
}
