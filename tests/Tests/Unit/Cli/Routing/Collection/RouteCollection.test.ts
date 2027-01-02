/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliRoutingData } from '../../../../../../src/Valkyrja/Cli/Routing/Data/CliRoutingData.ts';
import { Route } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { CliRoutingInvalidRouteNameException } from '../../../../../../src/Valkyrja/Cli/Routing/Throwable/Exception/CliRoutingInvalidRouteNameException.ts';

import { RouteVectorFixture } from '../../../../Fixtures/Cli/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/RouteVectorContract.ts';

const handler = (): OutputContract => ({}) as unknown as OutputContract;

describe('RouteCollection', () => {
    it('adds routes and looks them up by name', () => {
        const route = new Route('build', 'desc', handler);
        const collection = new RouteCollection().add(route);

        expect(collection.has('build')).toBe(true);
        expect(collection.has('missing')).toBe(false);
        expect(collection.get('build')).toBe(route);
    });

    it('throws when getting an unknown route', () => {
        expect(() => new RouteCollection().get('missing')).toThrow(CliRoutingInvalidRouteNameException);
    });

    it('returns all routes resolved', () => {
        const build = new Route('build', 'desc', handler);
        const test = new Route('test', 'desc', handler);
        const collection = new RouteCollection().add(build, test);

        expect(collection.all()).toStrictEqual(
            new Map([
                ['build', build],
                ['test', test],
            ]),
        );
    });

    it('round-trips routes through data', () => {
        const route = new Route('build', 'desc', handler);
        const source = new RouteCollection().add(route);

        const data = source.getData();
        expect(data).toBeInstanceOf(CliRoutingData);

        const target = new RouteCollection();
        target.setFromData(data);

        expect(target.get('build')).toBe(route);
    });

    it('names the unknown route in the error', () => {
        expect(() => new RouteCollection().get('missing')).toThrow('`missing`');
    });

    it.for(VectorLoaderFixture.provide('cli.routing.collection.route-collection.add'))(
        'add: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, name } = input as { routes: (string | RouteVectorContract)[]; name: string };
                return RouteVectorFixture.createCollection(routes).get(name).getDescription();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.routing.collection.route-collection.all'))(
        'all: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                RouteVectorFixture.projectRoutes(
                    RouteVectorFixture.createCollection(
                        (input as { routes: (string | RouteVectorContract)[] }).routes,
                    ).all(),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.routing.collection.route-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, name } = input as { routes: (string | RouteVectorContract)[]; name: string };
                return RouteVectorFixture.requireRoute(RouteVectorFixture.createCollection(routes).get(name)).getName();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.routing.collection.route-collection.has'))(
        'has: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, name } = input as { routes: (string | RouteVectorContract)[]; name: string };
                return RouteVectorFixture.createCollection(routes).has(name);
            });
        },
    );
});
