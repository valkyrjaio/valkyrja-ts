/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { HttpRoutingData } from '../../../../../../src/Valkyrja/Http/Routing/Data/HttpRoutingData.ts';
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { HttpRoutingInvalidDynamicRouteNameException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidDynamicRouteNameException.ts';
import { HttpRoutingInvalidRouteNameException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidRouteNameException.ts';
import { HttpRoutingInvalidRoutePathException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidRoutePathException.ts';
import { HttpRoutingInvalidRouteRegexException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidRouteRegexException.ts';
import { CollectionFixture } from '../../../../Fixtures/Http/Routing/Collection/CollectionFixture.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

const handler = (): ResponseContract => ({}) as unknown as ResponseContract;

function collectionWithRoutes(): RouteCollection {
    const collection = new RouteCollection();
    collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));
    collection.add(
        new DynamicRoute('/users/{id}', 'users.show', '/users/(\\d+)', [new Parameter('id', '\\d+')], handler, [
            RequestMethod.GET,
        ]),
    );
    collection.add(new Route('/any', 'any.route', handler, [RequestMethod.ANY]));

    return collection;
}

describe('RouteCollection', () => {
    it('resolves static routes by path and name', () => {
        const collection = collectionWithRoutes();

        expect(collection.hasPath('/users', RequestMethod.GET)).toBe(true);
        expect(collection.hasPath('/missing', RequestMethod.GET)).toBe(false);
        expect(collection.getByPath('/users', RequestMethod.GET).getName()).toBe('users.index');
        expect(() => collection.getByPath('/missing', RequestMethod.GET)).toThrow(HttpRoutingInvalidRoutePathException);

        expect(collection.hasName('users.index')).toBe(true);
        expect(collection.getByName('users.index').getName()).toBe('users.index');
        expect(() => collection.getByName('missing')).toThrow(HttpRoutingInvalidRouteNameException);
    });

    it('resolves dynamic routes by regex', () => {
        const collection = collectionWithRoutes();

        expect(collection.hasRegex('/users/(\\d+)', RequestMethod.GET)).toBe(true);
        expect(collection.getByRegex('/users/(\\d+)', RequestMethod.GET).getName()).toBe('users.show');
        expect(() => collection.getByRegex('/missing', RequestMethod.GET)).toThrow(
            HttpRoutingInvalidRouteRegexException,
        );
    });

    it('supports the ANY pseudo-method for lookups', () => {
        const collection = collectionWithRoutes();

        expect(collection.hasPath('/users', RequestMethod.ANY)).toBe(true);
        expect(collection.hasRegex('/users/(\\d+)', RequestMethod.ANY)).toBe(true);
        expect(collection.getByPath('/any', RequestMethod.POST).getName()).toBe('any.route');
        expect(collection.getByPath('/users', RequestMethod.ANY).getName()).toBe('users.index');
        expect(collection.getByRegex('/users/(\\d+)', RequestMethod.ANY).getName()).toBe('users.show');
        expect(Object.keys(collection.getPaths(RequestMethod.ANY))).toContain('/users');
        expect(Object.keys(collection.getRegexes(RequestMethod.ANY))).toContain('/users/(\\d+)');
        expect(() => collection.getByPath('/missing', RequestMethod.ANY)).toThrow(HttpRoutingInvalidRoutePathException);
        expect(() => collection.getByRegex('/missing', RequestMethod.ANY)).toThrow(
            HttpRoutingInvalidRouteRegexException,
        );
    });

    it('lists paths, regexes, and all routes for a method', () => {
        const collection = collectionWithRoutes();

        expect(collection.getPaths(RequestMethod.GET)).toHaveProperty('/users');
        expect(collection.getRegexes(RequestMethod.GET)).toHaveProperty('/users/(\\d+)');
        expect(collection.getAll(RequestMethod.GET)).toHaveProperty('users.index');
    });

    it('lists the paths of every method, when some methods have none', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));
        collection.add(new Route('/posts', 'posts.create', handler, [RequestMethod.POST]));
        collection.add(new DynamicRoute('/posts/{id}', 'posts.show', '/a', [], handler, [RequestMethod.GET]));

        expect(collection.getPaths(RequestMethod.ANY)).toStrictEqual({
            '/users': 'users.index',
            '/posts': 'posts.create',
            '/posts/{id}': 'posts.show',
        });
    });

    it('returns an empty record for a method with no registered paths', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));

        expect(collection.getPaths(RequestMethod.DELETE)).toStrictEqual({});
    });

    it('throws when stored data references an unknown route name', () => {
        const collection = new RouteCollection();
        collection.setFromData(new HttpRoutingData({}, { GET: { '/orphan': 'missingName' } }));

        expect(() => collection.getByPath('/orphan', RequestMethod.GET)).toThrow(HttpRoutingInvalidRouteNameException);
    });

    it('throws when a regex resolves to a non-dynamic route', () => {
        const collection = new RouteCollection();
        collection.setFromData(
            new HttpRoutingData(
                { staticName: () => new Route('/static', 'staticName', handler, [RequestMethod.GET]) },
                {},
                {},
                { GET: { '/re': 'staticName' } },
            ),
        );

        expect(() => collection.getByRegex('/re', RequestMethod.GET)).toThrow(
            HttpRoutingInvalidDynamicRouteNameException,
        );
    });

    it('round-trips through data', () => {
        const source = collectionWithRoutes();
        const data = source.getData();

        expect(data).toBeInstanceOf(HttpRoutingData);

        const target = new RouteCollection();
        target.setFromData(data);

        expect(target.getByName('users.index').getName()).toBe('users.index');
    });

    it('does not register a route when assigned directly to the ANY method', () => {
        const collection = new CollectionFixture();
        const route = new Route('/direct', 'direct.route', handler, [RequestMethod.ANY]);
        const dynamicRoute = new DynamicRoute(
            '/direct/{id}',
            'direct.dynamic',
            '/direct/(\\d+)',
            [new Parameter('id', '\\d+')],
            handler,
            [RequestMethod.ANY],
        );

        collection.setRouteToRequestMethodWrapper(route, RequestMethod.ANY);
        collection.setRouteToRequestMethodWrapper(dynamicRoute, RequestMethod.ANY);

        expect(collection.hasPath('/direct', RequestMethod.ANY)).toBe(false);
        expect(collection.hasPath('/direct', RequestMethod.GET)).toBe(false);
        expect(collection.hasPath('/direct/{id}', RequestMethod.ANY)).toBe(false);
        expect(collection.getData()).toStrictEqual(new HttpRoutingData());
    });

    it('finds a dynamic route by its path', () => {
        const collection = collectionWithRoutes();

        expect(collection.hasPath('/users/{id}', RequestMethod.GET)).toBe(true);
        expect(collection.hasPath('/users/{id}', RequestMethod.POST)).toBe(false);
    });

    it('answers false for a name and a regex that no route has', () => {
        const collection = collectionWithRoutes();

        expect(collection.hasName('missing')).toBe(false);
        expect(collection.hasRegex('/missing', RequestMethod.GET)).toBe(false);
        expect(new RouteCollection().hasRegex('/users/(\\d+)', RequestMethod.GET)).toBe(false);
    });

    it('finds a route of any method, whichever method it has', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.create', handler, [RequestMethod.POST]));
        collection.add(
            new DynamicRoute('/users/{id}', 'users.update', '/users/(\\d+)', [], handler, [RequestMethod.PATCH]),
        );

        expect(collection.getByPath('/users', RequestMethod.ANY).getName()).toBe('users.create');
        expect(collection.getByRegex('/users/(\\d+)', RequestMethod.ANY).getName()).toBe('users.update');
    });

    it('names the path, the regex or the route in each error', () => {
        const collection = new RouteCollection();
        collection.setFromData(
            new HttpRoutingData(
                { staticName: () => new Route('/static', 'staticName', handler, [RequestMethod.GET]) },
                { GET: { '/orphan': 'missingName' } },
                {},
                { GET: { '/re': 'staticName' } },
            ),
        );

        expect(() => collection.getByPath('/missing', RequestMethod.GET)).toThrow(
            "The path '/missing' is not a valid route for the given method 'GET'",
        );
        expect(() => collection.getByRegex('/missing', RequestMethod.GET)).toThrow(
            "The regex '/missing' is not a valid route for the given method 'GET'",
        );
        expect(() => collection.getByName('missing')).toThrow("A route with the name 'missing' does not exist");
        expect(() => collection.getByPath('/orphan', RequestMethod.GET)).toThrow("Invalid name 'missingName' provided");
        expect(() => collection.getByRegex('/re', RequestMethod.GET)).toThrow('Invalid dynamic route staticName');
    });

    it('lists every route of any method, also when two routes share a path', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.HEAD, RequestMethod.GET]));
        collection.add(new Route('/users', 'users.create', handler, [RequestMethod.POST]));
        collection.add(new DynamicRoute('/users/{id}', 'users.show', '/a', [], handler, [RequestMethod.GET]));
        collection.add(new DynamicRoute('/users/{id}', 'users.delete', '/b', [], handler, [RequestMethod.DELETE]));

        expect(Object.keys(collection.getAll(RequestMethod.ANY)).sort()).toStrictEqual([
            'users.create',
            'users.delete',
            'users.index',
            'users.show',
        ]);
    });

    it('lists the static and the dynamic routes of one method', () => {
        const collection = collectionWithRoutes();

        expect(Object.keys(collection.getAll(RequestMethod.GET))).toStrictEqual([
            'users.index',
            'any.route',
            'users.show',
        ]);
        expect(collection.getPaths(RequestMethod.GET)).toStrictEqual({
            '/users': 'users.index',
            '/any': 'any.route',
            '/users/{id}': 'users.show',
        });
        expect(Object.keys(collection.getAll(RequestMethod.DELETE))).toStrictEqual(['any.route']);
        expect(new RouteCollection().getAll(RequestMethod.GET)).toStrictEqual({});
    });

    it('lists the static routes before the dynamic routes', () => {
        const collection = new RouteCollection();
        collection.add(new DynamicRoute('/users/{id}', 'users.show', '/a', [], handler, [RequestMethod.GET]));
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));
        collection.add(new Route('/posts', 'posts.create', handler, [RequestMethod.POST]));

        expect(Object.keys(collection.getAll(RequestMethod.GET))).toStrictEqual(['users.index', 'users.show']);
        expect(Object.keys(collection.getPaths(RequestMethod.GET))).toStrictEqual(['/users', '/users/{id}']);
        expect(Object.keys(collection.getAll(RequestMethod.ANY))).toStrictEqual([
            'users.index',
            'posts.create',
            'users.show',
        ]);
        expect(Object.keys(collection.getPaths(RequestMethod.ANY))).toStrictEqual(['/users', '/posts', '/users/{id}']);
    });

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.has-name'))(
        'has-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, name } = input as { routes: RouteVectorContract[]; name: string };

                return RouteVectorFixture.createCollection(routes).hasName(name);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.get-by-name'))(
        'get-by-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, name } = input as { routes: RouteVectorContract[]; name: string };

                return RouteVectorFixture.createCollection(routes).getByName(name).getPath();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.has-path'))(
        'has-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, path, method } = input as {
                    routes: RouteVectorContract[];
                    path: string;
                    method: RequestMethod;
                };

                return RouteVectorFixture.createCollection(routes).hasPath(path, method);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.get-by-path'))(
        'get-by-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, path, method } = input as {
                    routes: RouteVectorContract[];
                    path: string;
                    method: RequestMethod;
                };

                return RouteVectorFixture.createCollection(routes).getByPath(path, method).getName();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.get-paths'))(
        'get-paths: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, method } = input as { routes: RouteVectorContract[]; method: RequestMethod };

                return RouteVectorFixture.createCollection(routes).getPaths(method);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.collection.route-collection.get-all'))(
        'get-all: $id',
        async (vectorCase, context) => {
            // The case compares the names as a set
            const sorted = (vectorCase.expect as string[]).toSorted();

            await VectorAssertFixture.assertVector({ ...vectorCase, expect: sorted }, context, (input) => {
                const { routes, method } = input as { routes: RouteVectorContract[]; method: RequestMethod };

                return Object.keys(RouteVectorFixture.createCollection(routes).getAll(method)).toSorted();
            });
        },
    );
});
