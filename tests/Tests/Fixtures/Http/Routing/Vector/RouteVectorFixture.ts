/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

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
import { VectorConsumerExceptionFixture } from '../../../Vector/VectorConsumerExceptionFixture.ts';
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

        return RouteVectorFixture.withVectorData(new Route(route.path, route.name, RouteVectorFixture.handle), route);
    }

    /**
     * Create the dynamic route that a vector describes.
     */
    static createDynamicRoute(route: RouteVectorContract): DynamicRoute {
        return RouteVectorFixture.withVectorData(
            new DynamicRoute(
                route.path,
                route.name,
                route.regex ?? '',
                RouteVectorFixture.createParameters(route.parameters ?? []),
                RouteVectorFixture.handle,
            ),
            route,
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
     * Add what a vector gives to a route, and leave the rest at the defaults of the route.
     */
    private static withVectorData<T extends RouteContract>(route: T, vector: RouteVectorContract): T {
        if (vector.methods !== undefined) {
            route = route.withRequestMethods(...RouteVectorFixture.getRequestMethods(vector.methods));
        }

        if (vector.routeMatchedMiddleware !== undefined) {
            route = route.withRouteMatchedMiddleware(
                ...RouteVectorFixture.getMiddleware(vector.routeMatchedMiddleware),
            );
        }

        if (vector.routeDispatchedMiddleware !== undefined) {
            route = route.withRouteDispatchedMiddleware(
                ...RouteVectorFixture.getMiddleware(vector.routeDispatchedMiddleware),
            );
        }

        if (vector.throwableCaughtMiddleware !== undefined) {
            route = route.withThrowableCaughtMiddleware(
                ...RouteVectorFixture.getMiddleware(vector.throwableCaughtMiddleware),
            );
        }

        if (vector.sendingResponseMiddleware !== undefined) {
            route = route.withSendingResponseMiddleware(
                ...RouteVectorFixture.getMiddleware(vector.sendingResponseMiddleware),
            );
        }

        if (vector.responseSentMiddleware !== undefined) {
            route = route.withResponseSentMiddleware(
                ...RouteVectorFixture.getMiddleware(vector.responseSentMiddleware),
            );
        }

        if (vector.requestStruct !== undefined) {
            route = route.withRequestStruct(
                VectorAssertFixture.getNamedValue(RouteVectorFixture.requestStructs, vector.requestStruct),
            );
        }

        if (vector.responseStruct !== undefined) {
            route = route.withResponseStruct(
                VectorAssertFixture.getNamedValue(RouteVectorFixture.responseStructs, vector.responseStruct),
            );
        }

        return route;
    }
}
