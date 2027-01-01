/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { ValkyrjaFixture } from '../../../../Fixtures/Application/Kernel/ValkyrjaFixture.ts';
import { ApplicationComponentProvider } from '../../../../../../src/Valkyrja/Application/Provider/ApplicationComponentProvider.ts';
import { CliWithHttpApplicationComponentProvider } from '../../../../../../src/Valkyrja/Application/Provider/CliWithHttpApplicationComponentProvider.ts';
import { ApplicationProviderCycleException } from '../../../../../../src/Valkyrja/Application/Throwable/Exception/ApplicationProviderCycleException.ts';
import { CliInteractionComponentProvider } from '../../../../../../src/Valkyrja/Cli/Interaction/Provider/CliInteractionComponentProvider.ts';
import { CliMiddlewareComponentProvider } from '../../../../../../src/Valkyrja/Cli/Middleware/Provider/CliMiddlewareComponentProvider.ts';
import { CliRoutingComponentProvider } from '../../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingComponentProvider.ts';
import { CliServerComponentProvider } from '../../../../../../src/Valkyrja/Cli/Server/Provider/CliServerComponentProvider.ts';
import { ContainerComponentProvider } from '../../../../../../src/Valkyrja/Container/Provider/ContainerComponentProvider.ts';
import { EventComponentProvider } from '../../../../../../src/Valkyrja/Event/Provider/EventComponentProvider.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { CliApplicationComponentProvider } from '../../../../../../src/Valkyrja/Cli/Application/Provider/CliApplicationComponentProvider.ts';
import { HttpMessageComponentProvider } from '../../../../../../src/Valkyrja/Http/Message/Provider/HttpMessageComponentProvider.ts';
import { HttpMiddlewareComponentProvider } from '../../../../../../src/Valkyrja/Http/Middleware/Provider/HttpMiddlewareComponentProvider.ts';
import { HttpRoutingComponentProvider } from '../../../../../../src/Valkyrja/Http/Routing/Provider/HttpRoutingComponentProvider.ts';
import { HttpServerComponentProvider } from '../../../../../../src/Valkyrja/Http/Server/Provider/HttpServerComponentProvider.ts';
import { HttpRoutingCliComponentProvider } from '../../../../../../src/Valkyrja/Http/Routing/Provider/HttpRoutingCliComponentProvider.ts';

import { CliComponentProviderFixture } from '../../../../Fixtures/Application/Provider/CliComponentProviderFixture.ts';
import { CliContainerDataProviderFixture } from '../../../../Fixtures/Application/Provider/CliContainerDataProviderFixture.ts';
import { CliRouteComponentProviderFixture } from '../../../../Fixtures/Application/Provider/CliRouteComponentProviderFixture.ts';
import { CliRouteProviderFixture } from '../../../../Fixtures/Application/Provider/CliRouteProviderFixture.ts';
import { CliRoutingDataProviderFixture } from '../../../../Fixtures/Application/Provider/CliRoutingDataProviderFixture.ts';
import { CycleComponentProviderFixture } from '../../../../Fixtures/Application/Provider/CycleComponentProviderFixture.ts';
import { ComponentProviderFixture } from '../../../../Fixtures/Application/Provider/ComponentProviderFixture.ts';
import { EventComponentProviderFixture } from '../../../../Fixtures/Application/Provider/EventComponentProviderFixture.ts';
import { HttpComponentProviderFixture } from '../../../../Fixtures/Application/Provider/HttpComponentProviderFixture.ts';
import { HttpContainerDataProviderFixture } from '../../../../Fixtures/Application/Provider/HttpContainerDataProviderFixture.ts';
import { HttpRouteComponentProviderFixture } from '../../../../Fixtures/Application/Provider/HttpRouteComponentProviderFixture.ts';
import { HttpRouteProviderFixture } from '../../../../Fixtures/Application/Provider/HttpRouteProviderFixture.ts';
import { HttpRoutingDataProviderFixture } from '../../../../Fixtures/Application/Provider/HttpRoutingDataProviderFixture.ts';
import { ListenerProviderFixture } from '../../../../Fixtures/Event/Provider/ListenerProviderFixture.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

// Config's constructor is positional; providers is the 10th argument and callbacks the 11th.
const makeConfig = (
    providers: ComponentProviderContract[],
    callbacks: ((app: ApplicationContract) => void)[] = [],
): Config =>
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
        callbacks,
    );

interface KernelInternals {
    providers: unknown[];
    serviceProviders: unknown[];
    eventProviders: unknown[];
    cliRouteProviders: unknown[];
    httpRouteProviders: unknown[];
}

const internals = (app: ValkyrjaFixture): KernelInternals => app as unknown as KernelInternals;

describe('Application (Valkyrja kernel)', () => {
    it('does not set the timezone of the process', () => {
        vi.stubEnv('TZ', 'Asia/Tokyo');

        new ValkyrjaFixture(new Container(), new Config());

        expect(process.env['TZ']).toBe('Asia/Tokyo');

        vi.unstubAllEnvs();
    });

    it('exposes the container and config-derived getters with defaults', () => {
        const config = new Config();
        const container = new Container();

        const application = new ValkyrjaFixture(container, config);

        expect(application.getContainer()).toBe(container);
        expect(application.getEnvironment()).toBe(config.environment);
        expect(application.getDebugMode()).toBe(config.debugMode);
        expect(application.getVersion()).toBe(config.version);

        // The application component provider expands to its own sub-providers first, so
        // getProviders yields [Container, Event, Application].
        const providers = application.getProviders();
        expect(providers).toHaveLength(3);
        expect(providers[0]).toBeInstanceOf(ContainerComponentProvider);
        expect(providers[1]).toBeInstanceOf(EventComponentProvider);
        expect(providers[2]).toBeInstanceOf(ApplicationComponentProvider);
    });

    it('expands the providers of a custom component provider', () => {
        const config = makeConfig([new CliWithHttpApplicationComponentProvider(), new CliComponentProviderFixture()]);

        const providers = new ValkyrjaFixture(new Container(), config).getProviders();

        // Each provider follows the providers that it names.
        expect(providers.map((provider) => provider.constructor)).toEqual([
            ContainerComponentProvider,
            EventComponentProvider,
            ApplicationComponentProvider,
            CliInteractionComponentProvider,
            CliMiddlewareComponentProvider,
            CliRoutingComponentProvider,
            CliServerComponentProvider,
            CliApplicationComponentProvider,
            HttpMessageComponentProvider,
            HttpMiddlewareComponentProvider,
            HttpRoutingComponentProvider,
            HttpRoutingCliComponentProvider,
            HttpServerComponentProvider,
            CliWithHttpApplicationComponentProvider,
            CliComponentProviderFixture,
        ]);
    });

    it('getProviders expands nested component providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new ComponentProviderFixture()]));

        const providers = application.getProviders();

        expect(providers).toHaveLength(3);
        expect(providers[0]).toBeInstanceOf(CliComponentProviderFixture);
        expect(providers[1]).toBeInstanceOf(HttpComponentProviderFixture);
        expect(providers[2]).toBeInstanceOf(ComponentProviderFixture);
    });

    it('getProviders caches its result', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new ComponentProviderFixture()]));

        expect(internals(application).providers).toStrictEqual([]);

        const result = application.getProviders();

        expect(result).toHaveLength(3);
        expect(internals(application).providers).toBe(result);
        expect(application.getProviders()).toBe(result);
    });

    it('keeps a provider that the tree names twice in each list', () => {
        const provider = new CliComponentProviderFixture();
        const cliProviders = [new CliRouteProviderFixture()];
        const containerProviders = [new CliContainerDataProviderFixture()];
        const eventProviders = [new ListenerProviderFixture()];
        const httpProviders = [new HttpRouteProviderFixture()];
        vi.spyOn(provider, 'getCliProviders').mockReturnValue(cliProviders);
        vi.spyOn(provider, 'getContainerProviders').mockReturnValue(containerProviders);
        vi.spyOn(provider, 'getEventProviders').mockReturnValue(eventProviders);
        vi.spyOn(provider, 'getHttpProviders').mockReturnValue(httpProviders);

        const application = new ValkyrjaFixture(new Container(), makeConfig([provider, provider]));

        expect(application.getProviders()).toEqual([provider, provider]);
        expect(application.getCliProviders()).toEqual([...cliProviders, ...cliProviders]);
        expect(application.getContainerProviders()).toEqual([...containerProviders, ...containerProviders]);
        expect(application.getEventProviders()).toEqual([...eventProviders, ...eventProviders]);
        expect(application.getHttpProviders()).toEqual([...httpProviders, ...httpProviders]);
    });

    it('keeps a provider that two parents name', () => {
        const application = new ValkyrjaFixture(
            new Container(),
            makeConfig([new ComponentProviderFixture(), new ComponentProviderFixture()]),
        );

        expect(application.getProviders()).toHaveLength(6);
    });

    it('getProviders throws on each call for a cycle', () => {
        const application = new ValkyrjaFixture(
            new Container(),
            makeConfig([new CliComponentProviderFixture(), new CycleComponentProviderFixture()]),
        );
        const error = expect.objectContaining({
            message:
                'Component provider `CycleComponentProviderFixture` names itself through its dependencies: ' +
                'CycleComponentProviderFixture -> CycleDependencyComponentProviderFixture -> CycleComponentProviderFixture.',
            name: 'ApplicationProviderCycleException',
        }) as Error;

        expect(() => application.getProviders()).toThrow(ApplicationProviderCycleException);

        // The failed walk caches no partial list, so the second call reports the cycle again.
        expect(() => application.getProviders()).toThrow(error);
    });

    it('getContainerProviders collects results from all expanded providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new ComponentProviderFixture()]));

        const result = application.getContainerProviders();

        expect(result).toHaveLength(4);
        expect(result[0]).toBeInstanceOf(CliContainerDataProviderFixture);
        expect(result[1]).toBeInstanceOf(CliRoutingDataProviderFixture);
        expect(result[2]).toBeInstanceOf(HttpContainerDataProviderFixture);
        expect(result[3]).toBeInstanceOf(HttpRoutingDataProviderFixture);
    });

    it('getContainerProviders caches its result', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new ComponentProviderFixture()]));

        expect(internals(application).serviceProviders).toStrictEqual([]);

        const result = application.getContainerProviders();

        expect(result).toHaveLength(4);
        expect(internals(application).serviceProviders).toBe(result);
        expect(application.getContainerProviders()).toBe(result);
    });

    it('getEventProviders collects results from all expanded providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new EventComponentProviderFixture()]));

        const result = application.getEventProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(ListenerProviderFixture);
    });

    it('getEventProviders caches its result', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new EventComponentProviderFixture()]));

        expect(internals(application).eventProviders).toStrictEqual([]);

        const result = application.getEventProviders();

        expect(result).toHaveLength(1);
        expect(internals(application).eventProviders).toBe(result);
        expect(application.getEventProviders()).toBe(result);
    });

    it('getCliProviders collects results from all expanded providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new CliRouteComponentProviderFixture()]));

        const result = application.getCliProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(CliRouteProviderFixture);
    });

    it('getCliProviders caches its result', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new CliRouteComponentProviderFixture()]));

        expect(internals(application).cliRouteProviders).toStrictEqual([]);

        const result = application.getCliProviders();

        expect(result).toHaveLength(1);
        expect(internals(application).cliRouteProviders).toBe(result);
        expect(application.getCliProviders()).toBe(result);
    });

    it('getHttpProviders collects results from all expanded providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new HttpRouteComponentProviderFixture()]));

        const result = application.getHttpProviders();

        expect(result).toHaveLength(1);
        expect(result[0]).toBeInstanceOf(HttpRouteProviderFixture);
    });

    it('getHttpProviders caches its result', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([new HttpRouteComponentProviderFixture()]));

        expect(internals(application).httpRouteProviders).toStrictEqual([]);

        const result = application.getHttpProviders();

        expect(result).toHaveLength(1);
        expect(internals(application).httpRouteProviders).toBe(result);
        expect(application.getHttpProviders()).toBe(result);
    });

    it('publishProviderCallbacks invokes each callback with the application', () => {
        const received: ApplicationContract[] = [];
        const config = makeConfig(
            [],
            [
                (app: ApplicationContract): void => {
                    received.push(app);
                },
                (app: ApplicationContract): void => {
                    received.push(app);
                },
            ],
        );

        const application = new ValkyrjaFixture(new Container(), config);
        application.publishProviderCallbacks();

        expect(received).toHaveLength(2);
        expect(received[0]).toBe(application);
        expect(received[1]).toBe(application);
    });

    it('the provider getters return empty arrays when there are no providers', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([]));

        expect(application.getProviders()).toHaveLength(0);
        expect(application.getContainerProviders()).toHaveLength(0);
        expect(application.getEventProviders()).toHaveLength(0);
        expect(application.getCliProviders()).toHaveLength(0);
        expect(application.getHttpProviders()).toHaveLength(0);
    });

    it('publishProviderCallbacks with no callbacks does nothing', () => {
        const application = new ValkyrjaFixture(new Container(), makeConfig([], []));

        expect(() => {
            application.publishProviderCallbacks();
        }).not.toThrow();
    });
});
