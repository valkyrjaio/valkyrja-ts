/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { Parameter } from '../../../../../../src/Valkyrja/Http/Routing/Data/Parameter.ts';
import { HttpRoutingInvalidRouteParameterException } from '../../../../../../src/Valkyrja/Http/Routing/Throwable/Exception/HttpRoutingInvalidRouteParameterException.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { ParameterVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/ParameterVectorContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

const handler = (): ResponseContract => ({}) as unknown as ResponseContract;

describe('DynamicRoute', () => {
    it('exposes its regex and parameters immutably', () => {
        const parameter = new Parameter('id', '\\d+');
        const route = new DynamicRoute('/users/{id}', 'users.show', '/users/(\\d+)', [parameter], handler);

        expect(route.getRegex()).toBe('/users/(\\d+)');
        expect(route.getParameters()).toStrictEqual([parameter]);

        expect(route.withRegex('/x/(\\d+)').getRegex()).toBe('/x/(\\d+)');

        const other = new Parameter('slug', '[a-z]+');
        expect(route.withParameters(other).getParameters()).toStrictEqual([other]);
        expect(route.withAddedParameters(other).getParameters()).toHaveLength(2);
    });

    it('inherits the route name and path', () => {
        const route = new DynamicRoute('/users/{id}', 'users.show', '/users/(\\d+)', [], handler);

        expect(route.getName()).toBe('users.show');
        expect(route.getPath()).toBe('/users/{id}');
    });

    it('defaults to HEAD and GET, without middleware', () => {
        const route = new DynamicRoute('/users/{id}', 'users.show', '', [], handler);

        expect(route.getRequestMethods()).toStrictEqual([RequestMethod.HEAD, RequestMethod.GET]);
        expect(route.getRouteMatchedMiddleware()).toStrictEqual([]);
        expect(route.getRouteDispatchedMiddleware()).toStrictEqual([]);
        expect(route.getThrowableCaughtMiddleware()).toStrictEqual([]);
        expect(route.getSendingResponseMiddleware()).toStrictEqual([]);
        expect(route.getResponseSentMiddleware()).toStrictEqual([]);
    });

    it('returns a parameter by its name', () => {
        const id = new Parameter('id', '\\d+');
        const slug = new Parameter('slug', '[a-z]+');
        const route = new DynamicRoute('/{id}/{slug}', 'show', '', [id, slug], handler);

        expect(route.getParameter('slug')).toBe(slug);
        expect(route.hasParameter('slug')).toBe(true);
        expect(route.hasParameter('other')).toBe(false);
        expect(() => route.getParameter('other')).toThrow(
            new HttpRoutingInvalidRouteParameterException("No parameter named 'other' exists on this route"),
        );
    });

    it.for(VectorLoaderFixture.provide('http.routing.data.dynamic-route.get-parameter'))(
        'get-parameter: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, name } = input as { route: RouteVectorContract; name: string };
                const parameter = RouteVectorFixture.createDynamicRoute(route).getParameter(name);

                return { name: parameter.getName(), regex: RouteVectorFixture.getRegexName(parameter.getRegex()) };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.dynamic-route.has-parameter'))(
        'has-parameter: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, name } = input as { route: RouteVectorContract; name: string };

                return RouteVectorFixture.createDynamicRoute(route).hasParameter(name);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.dynamic-route.with-parameters'))(
        'with-parameters: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, parameters } = input as {
                    route: RouteVectorContract;
                    parameters: ParameterVectorContract[];
                };

                return RouteVectorFixture.getParameterNames(
                    RouteVectorFixture.createDynamicRoute(route)
                        .withParameters(...RouteVectorFixture.createParameters(parameters))
                        .getParameters(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.routing.data.dynamic-route.with-added-parameters'))(
        'with-added-parameters: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { route, parameters } = input as {
                    route: RouteVectorContract;
                    parameters: ParameterVectorContract[];
                };

                return RouteVectorFixture.getParameterNames(
                    RouteVectorFixture.createDynamicRoute(route)
                        .withAddedParameters(...RouteVectorFixture.createParameters(parameters))
                        .getParameters(),
                );
            });
        },
    );
});
