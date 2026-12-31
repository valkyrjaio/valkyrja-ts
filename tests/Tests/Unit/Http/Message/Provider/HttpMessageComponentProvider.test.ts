/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpMessageComponentProvider } from '../../../../../../src/Valkyrja/Http/Message/Provider/HttpMessageComponentProvider.ts';
import { HttpMessageServiceProvider } from '../../../../../../src/Valkyrja/Http/Message/Provider/HttpMessageServiceProvider.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('HttpMessageComponentProvider', () => {
    const provider = new HttpMessageComponentProvider();

    it('wires the message service provider', () => {
        expect(provider.getContainerProviders(app)[0]).toBeInstanceOf(HttpMessageServiceProvider);
    });

    it('returns no component, event, cli, or http providers', () => {
        expect(provider.getComponentProviders(app)).toHaveLength(0);
        expect(provider.getEventProviders(app)).toHaveLength(0);
        expect(provider.getCliProviders(app)).toHaveLength(0);
        expect(provider.getHttpProviders(app)).toHaveLength(0);
    });

    it.for(
        VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-component-providers'),
    )('get-component-providers: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, () =>
            provider.getComponentProviders(app).map((item: object): string => item.constructor.name),
        );
    });

    it.for(
        VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-container-providers'),
    )('get-container-providers: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, () =>
            provider.getContainerProviders(app).map((item: object): string => item.constructor.name),
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-event-providers'))(
        'get-event-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                provider.getEventProviders(app).map((item: object): string => item.constructor.name),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-cli-providers'))(
        'get-cli-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                provider.getCliProviders(app).map((item: object): string => item.constructor.name),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-http-providers'))(
        'get-http-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                provider.getHttpProviders(app).map((item: object): string => item.constructor.name),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-grpc-providers'))(
        'get-grpc-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                VectorAssertFixture.unsupported('TS has no HttpMessageComponentProvider.getGrpcProviders'),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.provider.http-message-component-provider.get-queue-providers'))(
        'get-queue-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                VectorAssertFixture.unsupported('TS has no HttpMessageComponentProvider.getQueueProviders'),
            );
        },
    );
});
