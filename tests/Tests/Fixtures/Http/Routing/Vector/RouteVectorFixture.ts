/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { requestMethodFrom } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { Regex } from '../../../../../../src/Valkyrja/Http/Routing/Constant/Regex.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { Processor } from '../../../../../../src/Valkyrja/Http/Routing/Processor/Processor.ts';
import { Cast } from '../../../../../../src/Valkyrja/Type/Data/Cast.ts';
import { IntTypeFixture } from '../../../Type/IntTypeFixture.ts';
import { VectorAssertFixture } from '../../../Vector/VectorAssertFixture.ts';
import { FirstMiddlewareFixture } from './FirstMiddlewareFixture.ts';
import { QueryRequestStructFixture } from './QueryRequestStructFixture.ts';
import { ResponseStructFixture } from './ResponseStructFixture.ts';
import { SecondMiddlewareFixture } from './SecondMiddlewareFixture.ts';

import type { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { ParameterContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/ParameterContract.ts';
import type { RouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';
import type { ParameterVectorContract } from './Contract/ParameterVectorContract.ts';
import type { RouteVectorContract } from './Contract/RouteVectorContract.ts';

/**
 * Builds the routes that the routing vectors describe, and projects them to neutral data.
 */
export class RouteVectorFixture {
    // A route holds the middleware of each stage and constructs none, so one class serves every stage
    private static readonly middleware = { FirstMiddlewareFixture, SecondMiddlewareFixture } as unknown as Record<
        string,
        new (...args: unknown[]) => never
    >;

    private static readonly requestStructs = { QueryRequestStructFixture: new QueryRequestStructFixture([]) };

    private static readonly responseStructs = { ResponseStructFixture: new ResponseStructFixture({}) };

    /**
     * Get the response that the handler of every vector route returns.
     */
    static handle(): ResponseContract {
        return new Response();
    }

    /**
     * Create the route that a vector describes, which is dynamic when it has parameters or a pattern.
     */
    static createRoute(route: RouteVectorContract): RouteContract {
        if (route.parameters !== undefined || route.regex !== undefined) {
            return RouteVectorFixture.createDynamicRoute(route);
        }

        return new Route(
            route.path,
            route.name,
            RouteVectorFixture.handle,
            ...RouteVectorFixture.getRouteArguments(route),
        );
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
            ...RouteVectorFixture.getRouteArguments(route),
        );
    }

    /**
     * Create a collection of the routes that a vector describes, each one processed first.
     */
    static createCollection(routes: RouteVectorContract[]): RouteCollection {
        const collection = new RouteCollection();
        const processor = new Processor();

        for (const route of routes) {
            collection.add(processor.route(RouteVectorFixture.createRoute(route)));
        }

        return collection;
    }

    /**
     * Create a container, which holds the cast types unless a vector leaves them out.
     */
    static createContainer(castTypesBound = true): Container {
        const container = new Container();

        if (castTypesBound) {
            container.bind(IntTypeFixture.ID, IntTypeFixture.make);
        }

        return container;
    }

    /**
     * Get the name and the parameter values of a matched route, or null when no route matched.
     */
    static getMatch(route: RouteContract | null): Record<string, unknown> | null {
        if (route === null) {
            return null;
        }

        const parameters = route instanceof DynamicRoute ? route.getParameters() : [];

        return {
            name: route.getName(),
            parameters: Object.fromEntries(
                parameters.map((parameter) => {
                    const value = parameter.getValue();

                    return [parameter.getName(), value instanceof IntTypeFixture ? { type: value.asValue() } : value];
                }),
            ),
        };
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
            throw new VectorDefectException(`No \`Regex\` constant holds the pattern \`${regex}\``);
        }

        return name;
    }

    /**
     * Get the names of parameters, in order.
     */
    static getParameterNames(parameters: ParameterContract[]): string[] {
        return parameters.map((parameter) => parameter.getName());
    }

    /**
     * Get the middleware that the ids of a vector name.
     */
    static getMiddleware(ids: string[]): (new (...args: unknown[]) => never)[] {
        return ids.map((id) => VectorAssertFixture.getNamedValue(RouteVectorFixture.middleware, id));
    }

    /**
     * Get the ids of middleware, in order.
     */
    static getMiddlewareIds(middleware: (new (...args: unknown[]) => unknown)[]): string[] {
        return middleware.map((item) => item.name);
    }

    /**
     * Get the request methods that the values of a vector name.
     */
    static getRequestMethods(methods: string[]): RequestMethod[] {
        return methods.map((method) => requestMethodFrom(method));
    }

    /**
     * Get the last constructor arguments of a route, undefined where the vector leaves the default.
     */
    private static getRouteArguments(route: RouteVectorContract) {
        const middleware = (ids?: string[]) => ids && RouteVectorFixture.getMiddleware(ids);

        return [
            route.methods && RouteVectorFixture.getRequestMethods(route.methods),
            middleware(route.routeMatchedMiddleware),
            middleware(route.routeDispatchedMiddleware),
            middleware(route.throwableCaughtMiddleware),
            middleware(route.sendingResponseMiddleware),
            middleware(route.responseSentMiddleware),
            route.requestStruct === undefined
                ? undefined
                : VectorAssertFixture.getNamedValue(RouteVectorFixture.requestStructs, route.requestStruct),
            route.responseStruct === undefined
                ? undefined
                : VectorAssertFixture.getNamedValue(RouteVectorFixture.responseStructs, route.responseStruct),
        ] as const;
    }
}
