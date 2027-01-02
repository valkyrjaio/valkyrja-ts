/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import { VectorFailureException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorFailureException.ts';

import { Argument } from '../../../../../src/Valkyrja/Cli/Interaction/Argument/Argument.ts';
import { Option } from '../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { Output } from '../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { RouteCollection } from '../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { RouteContract } from '../../../../../src/Valkyrja/Cli/Routing/Data/Contract/RouteContract.ts';
import { ArgumentParameter } from '../../../../../src/Valkyrja/Cli/Routing/Data/ArgumentParameter.ts';
import { OptionParameter } from '../../../../../src/Valkyrja/Cli/Routing/Data/OptionParameter.ts';
import { Route } from '../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { ArgumentMode } from '../../../../../src/Valkyrja/Cli/Routing/Enum/ArgumentMode.ts';
import { ArgumentValueMode } from '../../../../../src/Valkyrja/Cli/Routing/Enum/ArgumentValueMode.ts';
import { OptionMode } from '../../../../../src/Valkyrja/Cli/Routing/Enum/OptionMode.ts';
import { OptionValueMode } from '../../../../../src/Valkyrja/Cli/Routing/Enum/OptionValueMode.ts';

import { VectorAssertFixture } from '../../Vector/VectorAssertFixture.ts';
import { InteractionVectorFixture } from './InteractionVectorFixture.ts';

import type { ParameterContract } from '../../../../../src/Valkyrja/Cli/Routing/Data/Contract/ParameterContract.ts';
import type { ArgumentParameterVectorContract } from './Contract/ArgumentParameterVectorContract.ts';
import type { OptionParameterVectorContract } from './Contract/OptionParameterVectorContract.ts';
import type { RouteVectorContract } from './Contract/RouteVectorContract.ts';

/**
 * Builds the routes and the parameters that the Cli vectors describe, and projects them to neutral data.
 */
export class RouteVectorFixture {
    /**
     * Create an argument parameter, where a field that the vector does not give keeps the default of the port.
     */
    static createArgumentParameter(parameter: ArgumentParameterVectorContract): ArgumentParameter {
        return new ArgumentParameter(
            parameter.name ?? 'name',
            parameter.description ?? 'The description',
            undefined,
            parameter.mode === undefined ? undefined : VectorAssertFixture.getNamedValue(ArgumentMode, parameter.mode),
            parameter.valueMode === undefined
                ? undefined
                : VectorAssertFixture.getNamedValue(ArgumentValueMode, parameter.valueMode),
            parameter.arguments?.map((value) => new Argument(value)),
        );
    }

    /**
     * Create an option parameter, where a field that the vector does not give keeps the default of the port.
     */
    static createOptionParameter(parameter: OptionParameterVectorContract): OptionParameter {
        const name = parameter.name ?? 'name';

        return new OptionParameter(
            name,
            parameter.description ?? 'The description',
            undefined,
            undefined,
            parameter.defaultValue,
            parameter.shortNames,
            parameter.validValues,
            parameter.options?.flatMap((option) =>
                typeof option === 'string'
                    ? [new Option(name, option)]
                    : InteractionVectorFixture.createOptions([option]),
            ),
            parameter.mode === undefined ? undefined : VectorAssertFixture.getNamedValue(OptionMode, parameter.mode),
            parameter.valueMode === undefined
                ? undefined
                : VectorAssertFixture.getNamedValue(OptionValueMode, parameter.valueMode),
        );
    }

    /**
     * Create a route, where a text stands for a route with that name.
     */
    static createRoute(
        route: string | RouteVectorContract,
        handler: ConstructorParameters<typeof Route>[2] = () => new Output(),
    ): Route {
        const vector = typeof route === 'string' ? { name: route } : route;

        return new Route(vector.name, vector.description ?? 'The description', handler)
            .withArguments(
                ...(vector.arguments ?? []).map((parameter) => RouteVectorFixture.createArgumentParameter(parameter)),
            )
            .withOptions(
                ...(vector.options ?? []).map((parameter) => RouteVectorFixture.createOptionParameter(parameter)),
            );
    }

    /**
     * Create a collection, and add each route to it, in order.
     */
    static createCollection(
        routes: (string | RouteVectorContract)[],
        handler?: ConstructorParameters<typeof Route>[2],
    ): RouteCollection {
        const collection = new RouteCollection();

        for (const route of routes) {
            collection.add(RouteVectorFixture.createRoute(route, handler));
        }

        return collection;
    }

    /**
     * Get a route that an operation returned, and fail the operation when the value is no route.
     */
    static requireRoute(route: unknown): RouteContract {
        if (!RouteContract.instanceOf(route)) {
            throw new VectorFailureException('The operation returned a value that is not a route');
        }

        return route;
    }

    /**
     * Project the values of a parameter to neutral data.
     */
    static projectValues(parameter: ParameterContract): Record<string, unknown> {
        return {
            isProvided: parameter.isProvided(),
            hasFirstValue: parameter.hasFirstValue(),
            firstValue: parameter.getFirstValue(),
            values: parameter.getValues(),
        };
    }

    /**
     * Project parameters to a map of each name to the values of the parameter.
     */
    static projectParameters(parameters: ParameterContract[]): Record<string, string[]> {
        return Object.fromEntries(parameters.map((parameter) => [parameter.getName(), parameter.getValues()]));
    }

    /**
     * Project routes to the name of each one, in order.
     */
    static projectRoutes(routes: Record<string, RouteContract>): string[] {
        return Object.values(routes).map((route) => route.getName());
    }
}
