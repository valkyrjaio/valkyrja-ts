/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { CliApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/CliApplicationContract.ts';
import { CliValkyrja } from '../../../../../src/Valkyrja/Application/Kernel/CliValkyrja.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { HttpRouteComponentProviderFixture } from '../../../Fixtures/Application/Provider/HttpRouteComponentProviderFixture.ts';
import { ComponentProviderFixture } from '../../../Fixtures/Application/Provider/ComponentProviderFixture.ts';
import { CliRouteComponentProviderFixture } from '../../../Fixtures/Application/Provider/CliRouteComponentProviderFixture.ts';
import { CliRouteProviderFixture } from '../../../Fixtures/Application/Provider/CliRouteProviderFixture.ts';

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

const internals = (app: CliValkyrja): { cliRouteProviders: unknown[] } =>
    app as unknown as { cliRouteProviders: unknown[] };

describe('CliValkyrja', () => {
    it('implements CliApplicationContract', () => {
        expect(CliApplicationContract.instanceOf(new CliValkyrja(new Container(), makeConfig([])))).toBe(true);
    });

    it('getCliProviders collects from the providers that implement CliComponentProviderContract', () => {
        const application = new CliValkyrja(
            new Container(),
            makeConfig([new HttpRouteComponentProviderFixture(), new CliRouteComponentProviderFixture()]),
        );

        const result = application.getCliProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(CliRouteProviderFixture);
    });

    it('getCliProviders collects from nested component providers', () => {
        const application = new CliValkyrja(new Container(), makeConfig([new ComponentProviderFixture()]));

        const result = application.getCliProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(CliRouteProviderFixture);
    });

    it('getCliProviders caches its result', () => {
        const application = new CliValkyrja(new Container(), makeConfig([new CliRouteComponentProviderFixture()]));

        expect(internals(application).cliRouteProviders).toStrictEqual([]);

        const result = application.getCliProviders();

        expect(result).toHaveLength(1);
        expect(internals(application).cliRouteProviders).toBe(result);
        expect(application.getCliProviders()).toBe(result);
    });

    it('getCliProviders is empty when no provider implements CliComponentProviderContract', () => {
        const application = new CliValkyrja(new Container(), makeConfig([new HttpRouteComponentProviderFixture()]));

        expect(application.getCliProviders()).toHaveLength(0);
    });
});
