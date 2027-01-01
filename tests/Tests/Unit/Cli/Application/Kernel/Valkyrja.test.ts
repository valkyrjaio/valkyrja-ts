/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { CliConfig } from '../../../../../../src/Valkyrja/Cli/Application/Data/CliConfig.ts';
import { Valkyrja } from '../../../../../../src/Valkyrja/Cli/Application/Kernel/Valkyrja.ts';
import { CliRouteComponentProviderFixture } from '../../../../Fixtures/Application/Provider/CliRouteComponentProviderFixture.ts';
import { CliRouteProviderFixture } from '../../../../Fixtures/Application/Provider/CliRouteProviderFixture.ts';

import type { ComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

const makeApplication = (...providers: ComponentProviderContract[]): Valkyrja =>
    new Valkyrja(
        new Container(),
        new CliConfig(
            'App',
            '/',
            '1.0.0',
            'production',
            false,
            'UTC',
            '',
            'Data',
            'Data',
            'valkyrja',
            'list',
            providers,
        ),
    );

describe('Valkyrja', () => {
    it('getCliProviders collects the route providers in order, and keeps a repeat', () => {
        const provider = new CliRouteComponentProviderFixture();
        const first = new CliRouteProviderFixture();
        const second = new CliRouteProviderFixture();
        vi.spyOn(provider, 'getCliProviders').mockReturnValue([first, second]);

        const result = makeApplication(provider, provider).getCliProviders();

        expect(result).toHaveLength(4);
        expect(result[0]).toBe(first);
        expect(result[1]).toBe(second);
        expect(result[2]).toBe(first);
        expect(result[3]).toBe(second);
    });

    it('getCliProviders passes over a provider that does not implement the Cli contract', () => {
        // The provider of another protocol has no getCliProviders method.
        const provider = { getComponentProviders: () => [] } as unknown as ComponentProviderContract;

        const result = makeApplication(provider, new CliRouteComponentProviderFixture()).getCliProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(CliRouteProviderFixture);
    });

    it('getCliProviders caches its result', () => {
        const provider = new CliRouteComponentProviderFixture();
        const getCliProviders = vi.spyOn(provider, 'getCliProviders');
        const application = makeApplication(provider);

        const result = application.getCliProviders();

        expect(application.getCliProviders()).toBe(result);
        expect(getCliProviders).toHaveBeenCalledExactlyOnceWith(application);
    });
});
