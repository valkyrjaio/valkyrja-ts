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
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { Url } from '../../../../../../src/Valkyrja/Http/Routing/Url/Url.ts';
import { RouteVectorFixture } from '../../../../Fixtures/Http/Routing/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RouteVectorContract } from '../../../../Fixtures/Http/Routing/Vector/Contract/RouteVectorContract.ts';

const handler = (): ResponseContract => ({}) as unknown as ResponseContract;

describe('Url', () => {
    it('builds a url from a route name, substituting parameters', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users/{id}/posts/{post}', 'users.posts', handler, [RequestMethod.GET]));

        const url = new Url(collection);

        expect(url.getUrl('users.posts', { id: 5, post: 'hello' })).toBe('/users/5/posts/hello');
    });

    it.for(VectorLoaderFixture.provide('http.routing.url.url.get-url'))('get-url: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { routes, name, data } = input as {
                routes: RouteVectorContract[];
                name: string;
                data: Record<string, string | number>;
            };

            return new Url(RouteVectorFixture.createCollection(routes)).getUrl(name, data);
        });
    });
});
