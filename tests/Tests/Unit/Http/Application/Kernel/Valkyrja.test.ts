/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { HttpConfig } from '../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';
import { Valkyrja } from '../../../../../../src/Valkyrja/Http/Application/Kernel/Valkyrja.ts';
import { HttpRouteComponentProviderFixture } from '../../../../Fixtures/Application/Provider/HttpRouteComponentProviderFixture.ts';
import { HttpRouteProviderFixture } from '../../../../Fixtures/Application/Provider/HttpRouteProviderFixture.ts';

import type { ComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

const makeApplication = (...providers: ComponentProviderContract[]): Valkyrja =>
    new Valkyrja(
        new Container(),
        new HttpConfig('App', '/', '1.0.0', 'production', false, 'UTC', '', 'Data', 'Data', providers),
    );

describe('Valkyrja', () => {
    it('getHttpProviders collects the route providers in order, and keeps a repeat', () => {
        const provider = new HttpRouteComponentProviderFixture();
        const first = new HttpRouteProviderFixture();
        const second = new HttpRouteProviderFixture();
        vi.spyOn(provider, 'getHttpProviders').mockReturnValue([first, second]);

        const result = makeApplication(provider, provider).getHttpProviders();

        expect(result).toHaveLength(4);
        expect(result[0]).toBe(first);
        expect(result[1]).toBe(second);
        expect(result[2]).toBe(first);
        expect(result[3]).toBe(second);
    });

    it('getHttpProviders passes over a provider that does not implement the Http contract', () => {
        // The provider of another protocol has no getHttpProviders method.
        const provider = { getComponentProviders: () => [] } as unknown as ComponentProviderContract;

        const result = makeApplication(provider, new HttpRouteComponentProviderFixture()).getHttpProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(HttpRouteProviderFixture);
    });

    it('getHttpProviders caches its result', () => {
        const provider = new HttpRouteComponentProviderFixture();
        const getHttpProviders = vi.spyOn(provider, 'getHttpProviders');
        const application = makeApplication(provider);

        const result = application.getHttpProviders();

        expect(application.getHttpProviders()).toBe(result);
        expect(getHttpProviders).toHaveBeenCalledExactlyOnceWith(application);
    });
});
