/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { HttpApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/HttpApplicationContract.ts';
import { HttpValkyrja } from '../../../../../src/Valkyrja/Application/Kernel/HttpValkyrja.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { CliRouteComponentProviderFixture } from '../../../Fixtures/Application/Provider/CliRouteComponentProviderFixture.ts';
import { ComponentProviderFixture } from '../../../Fixtures/Application/Provider/ComponentProviderFixture.ts';
import { HttpRouteComponentProviderFixture } from '../../../Fixtures/Application/Provider/HttpRouteComponentProviderFixture.ts';
import { HttpRouteProviderFixture } from '../../../Fixtures/Application/Provider/HttpRouteProviderFixture.ts';

import type { ComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

// Config's constructor is positional; providers is the 10th argument.
const makeConfig = (providers: ComponentProviderContract[]): Config =>
    new Config(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        providers,
    );

const internals = (app: HttpValkyrja): { httpRouteProviders: unknown[] } =>
    app as unknown as { httpRouteProviders: unknown[] };

describe('HttpValkyrja', () => {
    it('implements HttpApplicationContract', () => {
        expect(HttpApplicationContract.instanceOf(new HttpValkyrja(new Container(), makeConfig([])))).toBe(true);
    });

    it('getHttpProviders collects from the providers that implement HttpComponentProviderContract', () => {
        const application = new HttpValkyrja(
            new Container(),
            makeConfig([new CliRouteComponentProviderFixture(), new HttpRouteComponentProviderFixture()]),
        );

        const result = application.getHttpProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(HttpRouteProviderFixture);
    });

    it('getHttpProviders collects from nested component providers', () => {
        const application = new HttpValkyrja(new Container(), makeConfig([new ComponentProviderFixture()]));

        const result = application.getHttpProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(HttpRouteProviderFixture);
    });

    it('getHttpProviders caches its result', () => {
        const application = new HttpValkyrja(new Container(), makeConfig([new HttpRouteComponentProviderFixture()]));

        expect(internals(application).httpRouteProviders).toStrictEqual([]);

        const result = application.getHttpProviders();

        expect(result).toHaveLength(1);
        expect(internals(application).httpRouteProviders).toBe(result);
        expect(application.getHttpProviders()).toBe(result);
    });

    it('getHttpProviders is empty when no provider implements HttpComponentProviderContract', () => {
        const application = new HttpValkyrja(new Container(), makeConfig([new CliRouteComponentProviderFixture()]));

        expect(application.getHttpProviders()).toHaveLength(0);
    });
});
