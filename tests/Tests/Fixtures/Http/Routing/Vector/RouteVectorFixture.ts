/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { Regex } from '../../../../../../src/Valkyrja/Http/Routing/Constant/Regex.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { Cast } from '../../../../../../src/Valkyrja/Type/Data/Cast.ts';
import { VectorAssertFixture } from '../../../Vector/VectorAssertFixture.ts';
import { VectorConsumerExceptionFixture } from '../../../Vector/VectorConsumerExceptionFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { ParameterContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/ParameterContract.ts';
import type { ParameterVectorContract } from './Contract/ParameterVectorContract.ts';
import type { RouteVectorContract } from './Contract/RouteVectorContract.ts';

/**
 * Builds the routes that the routing vectors describe, and projects them to neutral data.
 */
export class RouteVectorFixture {
    /**
     * Get the response that the handler of every vector route returns.
     */
    static handle(): ResponseContract {
        return new Response();
    }

    /**
     * Create the dynamic route that a vector describes.
     */
    static createDynamicRoute(route: RouteVectorContract): DynamicRoute {
        return new DynamicRoute(
            route.path,
            route.name,
            route.regex ?? '',
            RouteVectorFixture.createParameters(route.parameters ?? []),
            RouteVectorFixture.handle,
        );
    }

    /**
     * Create the parameters that a vector describes.
     */
    static createParameters(parameters: ParameterVectorContract[]): ParameterContract[] {
        return parameters.map((parameter) => RouteVectorFixture.createParameter(parameter));
    }

    /**
     * Create the parameter that a vector describes.
     */
    static createParameter(parameter: ParameterVectorContract): ParameterContract {
        return new Parameter(
            parameter.name,
            VectorAssertFixture.getNamedValue(Regex, parameter.regex) as string,
            parameter.cast === undefined ? null : new Cast(parameter.cast.type, parameter.cast.convert),
            parameter.isOptional,
            parameter.shouldCapture,
            parameter.default,
            parameter.value,
        );
    }

    /**
     * Get the name of the first `Regex` constant that holds a pattern.
     */
    static getRegexName(regex: string): string {
        const name = Object.entries(Regex).find(([, pattern]) => pattern === regex)?.[0];

        if (name === undefined) {
            throw new VectorConsumerExceptionFixture(`No \`Regex\` constant holds the pattern \`${regex}\``);
        }

        return name;
    }

    /**
     * Get the names of parameters, in order.
     */
    static getParameterNames(parameters: ParameterContract[]): string[] {
        return parameters.map((parameter) => parameter.getName());
    }
}
