/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('MarshalUriFactory vectors', () => {
    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.get-header'))(
        'get-header: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () => {
                return VectorAssertFixture.unsupported('TS has no MarshalUriFactory.getHeader');
            });
        },
    );

    it.for(
        VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-host-and-port-from-headers'),
    )('marshal-host-and-port-from-headers: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, () => {
            return VectorAssertFixture.unsupported('TS has no MarshalUriFactory.marshalHostAndPortFromHeaders');
        });
    });

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-request-uri'))(
        'marshal-request-uri: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () => {
                return VectorAssertFixture.unsupported('TS has no MarshalUriFactory.marshalRequestUri');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.marshal-uri-from-server'))(
        'marshal-uri-from-server: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () => {
                return VectorAssertFixture.unsupported('TS has no MarshalUriFactory.marshalUriFromServer');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.uri.factory.marshal-uri-factory.strip-query-string'))(
        'strip-query-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () => {
                return VectorAssertFixture.unsupported('TS has no MarshalUriFactory.stripQueryString');
            });
        },
    );
});
