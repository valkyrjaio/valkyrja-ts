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
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { Matcher } from '../../../../../../src/Valkyrja/Http/Routing/Matcher/Matcher.ts';
import { Processor } from '../../../../../../src/Valkyrja/Http/Routing/Processor/Processor.ts';
import { Regex } from '../../../../../../src/Valkyrja/Http/Routing/Constant/Regex.ts';
import { HttpRoutingInvalidRoutePathException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidRoutePathException.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ContainerInvalidReferenceException } from '../../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerInvalidReferenceException.ts';
import { Cast } from '../../../../../../src/Valkyrja/Type/Data/Cast.ts';
import { TypeFixture } from '../../../../Fixtures/Type/TypeFixture.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { DynamicRouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/DynamicRouteContract.ts';
import type { RouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

interface MatchInput {
    routes: RouteVectorContract[];
    path: string;
    method: RequestMethod;
    castTypesBound?: boolean;
}

const handler = (): ResponseContract => ({}) as unknown as ResponseContract;

describe('Matcher', () => {
    it('matches a static route by normalized path', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('users/', RequestMethod.GET)?.getName()).toBe('users.index');
        expect(matcher.match('/missing', RequestMethod.GET)).toBeNull();
    });

    it('matches a dynamic route and binds the captured value', () => {
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute(
                '/users/{id}',
                'users.show',
                '/users/(?<id>\\d+)',
                [new Parameter('id', '\\d+')],
                handler,
                [RequestMethod.GET],
            ),
        );
        const matcher = new Matcher(collection, new Container());

        const route = matcher.match('/users/42', RequestMethod.GET) as DynamicRouteContract;
        expect(route.getName()).toBe('users.show');
        expect(route.getParameters()[0]?.getValue()).toBe('42');
    });

    it('falls back to parameter defaults when the regex has no named groups', () => {
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute(
                '/users/{id}',
                'users.show',
                '/users/(\\d+)',
                [new Parameter('id', '\\d+', null, false, true, 'fallback')],
                handler,
                [RequestMethod.GET],
            ),
        );
        const matcher = new Matcher(collection, new Container());

        const route = matcher.match('/users/42', RequestMethod.GET) as DynamicRouteContract;
        expect(route.getParameters()[0]?.getValue()).toBe('fallback');
    });

    it('casts a captured value, converting it or returning the type object', () => {
        const container = new Container();
        container.bind(TypeFixture.ID, TypeFixture.make);
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute(
                '/n/{n}',
                'n.show',
                '/n/(?<n>\\d+)',
                [new Parameter('n', '\\d+').withCast(new Cast(TypeFixture.ID))],
                handler,
                [RequestMethod.GET],
            ),
        );
        collection.add(
            new DynamicRoute(
                '/m/{m}',
                'm.show',
                '/m/(?<m>\\d+)',
                [new Parameter('m', '\\d+').withCast(new Cast(TypeFixture.ID, false))],
                handler,
                [RequestMethod.GET],
            ),
        );
        const matcher = new Matcher(collection, container);

        expect((matcher.match('/n/7', RequestMethod.GET) as DynamicRouteContract).getParameters()[0]?.getValue()).toBe(
            'cast:7',
        );
        const type = (matcher.match('/m/7', RequestMethod.GET) as DynamicRouteContract).getParameters()[0]?.getValue();
        expect(type).toBeInstanceOf(TypeFixture);
        expect((type as TypeFixture).asValue()).toBe('cast:7');
    });

    it('throws when the cast type has no binding', () => {
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute(
                '/t/{t}',
                't.show',
                '/t/(?<t>\\d+)',
                [new Parameter('t', '\\d+').withCast(new Cast(TypeFixture.ID))],
                handler,
                [RequestMethod.GET],
            ),
        );
        const matcher = new Matcher(collection, new Container());

        expect(() => matcher.match('/t/3', RequestMethod.GET)).toThrow(ContainerInvalidReferenceException);
    });

    it('skips empty regexes while matching', () => {
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute('/empty', 'empty.show', '', [new Parameter('z', '.*')], handler, [RequestMethod.GET]),
        );
        collection.add(
            new DynamicRoute('/u/{id}', 'u.show', '/u/(?<id>\\d+)', [new Parameter('id', '\\d+')], handler, [
                RequestMethod.GET,
            ]),
        );
        const matcher = new Matcher(collection, new Container());

        expect((matcher.match('/u/9', RequestMethod.GET) as DynamicRouteContract).getName()).toBe('u.show');
    });

    it('keeps the parameter unchanged when there is no captured value', () => {
        const collection = new RouteCollection();
        collection.add(
            new DynamicRoute(
                '/items/{a}',
                'items.show',
                '/items(?:/(?<a>\\d+))?',
                [new Parameter('a', '\\d+', null, true)],
                handler,
                [RequestMethod.GET],
            ),
        );
        const matcher = new Matcher(collection, new Container());

        const route = matcher.match('/items', RequestMethod.GET) as DynamicRouteContract;
        expect(route.getParameters()[0]?.getValue()).toBeNull();
    });

    it('throws when a matching dynamic route has no parameters', () => {
        const collection = new RouteCollection();
        collection.add(new DynamicRoute('/x/{y}', 'x.show', '/x/(\\d+)', [], handler, [RequestMethod.GET]));
        const matcher = new Matcher(collection, new Container());

        expect(() => matcher.match('/x/5', RequestMethod.GET)).toThrow(HttpRoutingInvalidRoutePathException);
    });

    // -- End-to-end matching matrices (route built through the Processor) ----------------

    const processor = new Processor();

    function processed(
        path: string,
        name: string,
        parameters: Parameter[],
        methods: RequestMethod[] = [RequestMethod.GET],
    ): RouteContract {
        return processor.route(new DynamicRoute(path, name, '', parameters, handler, methods));
    }

    function paramValue(route: DynamicRouteContract, name: string): unknown {
        return route
            .getParameters()
            .find((parameter) => parameter.getName() === name)
            ?.getValue();
    }

    it.each([
        [Regex.NUM, '123', 'abc'],
        [Regex.ALPHA, 'abc', 'abc1'],
        [Regex.ALPHA_LOWERCASE, 'abc', 'Abc'],
        [Regex.ALPHA_UPPERCASE, 'ABC', 'abc'],
        [Regex.ALPHA_NUM, 'abc123', 'abc-1'],
        [Regex.ALPHA_NUM_UNDERSCORE, 'abc_123', 'abc-1'],
        [Regex.SLUG, 'My-slug-1', 'has_underscore'],
        [Regex.ANY, 'anything-1.x', null],
        [Regex.UUID, '66a39476-b630-4b95-8bfb-355f3d4843c5', 'not-a-uuid'],
        [Regex.UUID_V4, '78cbd961-d07b-4ef9-89a7-b4ec9d1a70f0', '11111111-1111-1111-1111-111111111111'],
        [Regex.ULID, '01KYGBV64MKWPK63CC1QH0VGF7', 'notaulid'],
        [Regex.VLID_V4, '04YHJMN6F5XHM497ZW', 'notavlid'],
    ])('matches a valid value and rejects an invalid one for a %s parameter', (typeRegex, valid, invalid) => {
        const collection = new RouteCollection();
        collection.add(processed('/{value}', 'typed', [new Parameter('value', typeRegex)]));
        const matcher = new Matcher(collection, new Container());

        const matched = matcher.match(`/${valid}`, RequestMethod.GET) as DynamicRouteContract | null;
        expect(matched).not.toBeNull();
        expect(paramValue(matched as DynamicRouteContract, 'value')).toBe(valid);

        if (invalid !== null) {
            expect(matcher.match(`/${invalid}`, RequestMethod.GET)).toBeNull();
        }
    });

    it('filters a dynamic route by request method', () => {
        const collection = new RouteCollection();
        collection.add(processed('/{name}', 'get-only', [new Parameter('name', Regex.ALPHA)], [RequestMethod.GET]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/foo', RequestMethod.GET)).not.toBeNull();
        expect(matcher.match('/foo', RequestMethod.POST)).toBeNull();
    });

    it('filters a static route by request method', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/only-get', 'get-only-static', handler, [RequestMethod.GET]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/only-get', RequestMethod.GET)?.getName()).toBe('get-only-static');
        expect(matcher.match('/only-get', RequestMethod.POST)).toBeNull();
    });

    it('normalizes a trailing slash before matching', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/foo', 'foo-static', handler, [RequestMethod.GET]));
        collection.add(processed('/bar/{x}', 'bar-dynamic', [new Parameter('x', Regex.ALPHA)]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/foo/', RequestMethod.GET)?.getName()).toBe('foo-static');
        expect(matcher.match('/bar/abc/', RequestMethod.GET)?.getName()).toBe('bar-dynamic');
    });

    it('prefers a static route over a dynamic route that would also match', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'static-users', handler, [RequestMethod.GET]));
        collection.add(processed('/{name}', 'any-name', [new Parameter('name', Regex.ALPHA)]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/users', RequestMethod.GET)?.getName()).toBe('static-users');
        expect(matcher.match('/other', RequestMethod.GET)?.getName()).toBe('any-name');
    });

    it('matches a dynamic route by its pattern and never by its literal path', () => {
        const collection = new RouteCollection();
        collection.add(processed('/users/{id}', 'user', [new Parameter('id', Regex.NUM)]));
        collection.add(processed('/tags/{tag}', 'tag', [new Parameter('tag', Regex.ANY)]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/users/{id}', RequestMethod.GET)).toBeNull();
        expect(matcher.match('/users/{id}', RequestMethod.ANY)).toBeNull();

        const tag = matcher.match('/tags/{tag}', RequestMethod.GET) as DynamicRouteContract;

        expect(paramValue(tag, 'tag')).toBe('{tag}');
    });

    it('matches a dynamic route without a placeholder by its path', () => {
        const collection = new RouteCollection();
        collection.add(processed('/reports', 'reports', [new Parameter('id', Regex.NUM)]));
        const matcher = new Matcher(collection, new Container());

        expect(matcher.match('/reports', RequestMethod.GET)?.getName()).toBe('reports');
        expect(matcher.match('/reports', RequestMethod.ANY)?.getName()).toBe('reports');
    });

    it('extracts multiple parameters', () => {
        const collection = new RouteCollection();
        collection.add(
            processed('/a/{x}/b/{y}', 'multi', [new Parameter('x', Regex.NUM), new Parameter('y', Regex.ALPHA)]),
        );
        const matcher = new Matcher(collection, new Container());

        const route = matcher.match('/a/12/b/two', RequestMethod.GET) as DynamicRouteContract;
        expect(paramValue(route, 'x')).toBe('12');
        expect(paramValue(route, 'y')).toBe('two');
    });

    it('does not bind a non-capturing parameter', () => {
        const collection = new RouteCollection();
        collection.add(processed('/{nc}', 'non-capture', [new Parameter('nc', Regex.ALPHA, null, false, false)]));
        const matcher = new Matcher(collection, new Container());

        const route = matcher.match('/abc', RequestMethod.GET) as DynamicRouteContract;
        expect(paramValue(route, 'nc')).toBeNull();
    });

    it('ignores repeated outer slashes', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', handler, [RequestMethod.GET]));

        expect(new Matcher(collection, new Container()).match('//users//', RequestMethod.GET)?.getName()).toBe(
            'users.index',
        );
    });

    it('does not cast a parameter that has no value', () => {
        const container = new Container();
        container.bind(TypeFixture.ID, TypeFixture.make);
        const collection = new RouteCollection();
        collection.add(
            processed('/items/{id?}', 'items.show', [new Parameter('id', Regex.NUM, new Cast(TypeFixture.ID), true)]),
        );

        const route = new Matcher(collection, container).match('/items', RequestMethod.GET) as DynamicRouteContract;

        expect(paramValue(route, 'id')).toBeNull();
    });

    it.for(VectorLoaderFixture.provide('http.routing.matcher.matcher.match'))(
        'match: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, path, method, castTypesBound } = input as MatchInput;
                const matcher = new Matcher(
                    RouteVectorFixture.createCollection(routes),
                    RouteVectorFixture.createContainer(castTypesBound),
                );

                return RouteVectorFixture.getMatch(matcher.match(path, method));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.matcher.matcher.match-static'))(
        'match-static: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, path, method, castTypesBound } = input as MatchInput;
                const matcher = new Matcher(
                    RouteVectorFixture.createCollection(routes),
                    RouteVectorFixture.createContainer(castTypesBound),
                );

                return RouteVectorFixture.getMatch(matcher.matchStatic(path, method));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.matcher.matcher.match-dynamic'))(
        'match-dynamic: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { routes, path, method, castTypesBound } = input as MatchInput;
                const matcher = new Matcher(
                    RouteVectorFixture.createCollection(routes),
                    RouteVectorFixture.createContainer(castTypesBound),
                );

                return RouteVectorFixture.getMatch(matcher.matchDynamic(path, method));
            });
        },
    );
});
