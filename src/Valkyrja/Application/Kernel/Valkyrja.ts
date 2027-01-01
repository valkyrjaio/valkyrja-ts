/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationProviderCycleException } from '../Throwable/Exception/ApplicationProviderCycleException.ts';

import type { ApplicationContract } from './Contract/ApplicationContract.ts';
import type { ConfigContract } from '../Data/Contract/ConfigContract.ts';
import type { ComponentProviderContract } from '../Provider/Contract/ComponentProviderContract.ts';
import type { ContainerContract } from '../../Container/Manager/Contract/ContainerContract.ts';
import type { ServiceProviderContract } from '../../Container/Provider/Contract/ServiceProviderContract.ts';
import type { ListenerProviderContract } from '../../Event/Provider/Contract/ListenerProviderContract.ts';
import type { CliRouteProviderContract } from '../../Cli/Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { HttpRouteProviderContract } from '../../Http/Routing/Provider/Contract/HttpRouteProviderContract.ts';

export class Valkyrja implements ApplicationContract {
    protected providers: ComponentProviderContract[] = [];
    protected serviceProviders: ServiceProviderContract[] = [];
    protected eventProviders: ListenerProviderContract[] = [];
    protected cliRouteProviders: CliRouteProviderContract[] = [];
    protected httpRouteProviders: HttpRouteProviderContract[] = [];

    // The classes of the providers from the config to the provider that the walk reads.
    protected readonly providerPath = new Set<object & { name: string }>();

    constructor(
        protected readonly container: ContainerContract,
        protected readonly config: ConfigContract,
    ) {
        this.bootstrapTimezone();
    }

    getContainer(): ContainerContract {
        return this.container;
    }

    publishProviderCallbacks(): void {
        for (const callback of this.config.callbacks) {
            callback(this);
        }
    }

    getProviders(): ComponentProviderContract[] {
        if (this.providers.length > 0) {
            return this.providers;
        }

        try {
            for (const provider of this.config.providers) {
                this.collectProviders(provider);
            }
        } catch (error) {
            // A failed walk caches no partial list, so the next call walks again.
            this.providers = [];

            throw error;
        }

        return this.providers;
    }

    protected collectProviders(provider: ComponentProviderContract): void {
        // A provider list constructs new instances each time it runs, so the path compares classes.
        const providerClass = provider.constructor;

        if (this.providerPath.has(providerClass)) {
            throw new ApplicationProviderCycleException(
                providerClass.name,
                [...this.providerPath].map((pathClass) => pathClass.name),
            );
        }

        this.providerPath.add(providerClass);

        try {
            for (const subProvider of provider.getComponentProviders(this)) {
                this.collectProviders(subProvider);
            }
        } finally {
            this.providerPath.delete(providerClass);
        }

        this.providers.push(provider);
    }

    getContainerProviders(): ServiceProviderContract[] {
        if (this.serviceProviders.length > 0) {
            return this.serviceProviders;
        }

        const providers: ServiceProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            providers.push(provider.getContainerProviders(this));
        }

        this.serviceProviders = providers.flat();

        return this.serviceProviders;
    }

    getEventProviders(): ListenerProviderContract[] {
        if (this.eventProviders.length > 0) {
            return this.eventProviders;
        }

        const providers: ListenerProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            providers.push(provider.getEventProviders(this));
        }

        this.eventProviders = providers.flat();

        return this.eventProviders;
    }

    getCliProviders(): CliRouteProviderContract[] {
        if (this.cliRouteProviders.length > 0) {
            return this.cliRouteProviders;
        }

        const providers: CliRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            providers.push(provider.getCliProviders(this));
        }

        this.cliRouteProviders = providers.flat();

        return this.cliRouteProviders;
    }

    getHttpProviders(): HttpRouteProviderContract[] {
        if (this.httpRouteProviders.length > 0) {
            return this.httpRouteProviders;
        }

        const providers: HttpRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            providers.push(provider.getHttpProviders(this));
        }

        this.httpRouteProviders = providers.flat();

        return this.httpRouteProviders;
    }

    getDebugMode(): boolean {
        return this.config.debugMode;
    }

    getEnvironment(): string {
        return this.config.environment;
    }

    getVersion(): string {
        return this.config.version;
    }

    protected bootstrapTimezone(): void {
        process.env['TZ'] = this.config.timezone;
    }
}
