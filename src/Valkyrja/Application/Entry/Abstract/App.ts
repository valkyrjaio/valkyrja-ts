/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Directory } from '../../Directory/Directory.ts';
import { ContainerServiceProvider } from '../../../Container/Provider/ContainerServiceProvider.ts';
import { Container } from '../../../Container/Manager/Container.ts';
import { ApplicationServiceId } from '../../Constant/ApplicationServiceId.ts';
import { ContainerServiceId } from '../../../Container/Constant/ContainerServiceId.ts';
import { ThrowableServiceId } from '../../../Throwable/Constant/ThrowableServiceId.ts';
import { CliHttpConfigContract } from '../../Data/Contract/CliHttpConfigContract.ts';
import { CliApplicationContract } from '../../Kernel/Contract/CliApplicationContract.ts';
import { HttpApplicationContract } from '../../Kernel/Contract/HttpApplicationContract.ts';

import type { ApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';
import type { ConfigContract } from '../../Data/Contract/ConfigContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ContainerData } from '../../../Container/Data/ContainerData.ts';
import type { ThrowableHandlerContract } from '../../../Throwable/Handler/Contract/ThrowableHandlerContract.ts';

let appStartTime: number | undefined;

// A static method cannot be abstract, so start and app type this as an entry that builds its
// protocol's application. The compiler then rejects a call on an entry that builds none.
type ProtocolApp<T extends ApplicationContract> = typeof App & {
    getApplication(container: ContainerContract, config: ConfigContract): T;
};

export abstract class App {
    static start<T extends ApplicationContract>(this: ProtocolApp<T>, config: ConfigContract): T {
        if (config.debugMode) {
            this.defaultExceptionHandler();
        }

        this.appStart();
        this.directory(config.dir);

        return this.app(config);
    }

    static appStart(): void {
        if (appStartTime === undefined) {
            appStartTime = performance.now();
        }
    }

    static directory(dir: string): void {
        Directory.basePath = dir;
    }

    static app<T extends ApplicationContract>(this: ProtocolApp<T>, config: ConfigContract): T {
        const container = this.getContainer();
        const app = this.getApplication(container, config);

        this.bootstrapServices(app, container, config);

        return app;
    }

    static bootstrapServices(app: ApplicationContract, container: ContainerContract, config: ConfigContract): void {
        container.setSingleton(ApplicationServiceId.ConfigContract, config);
        container.setSingleton(ApplicationServiceId.Config, config);

        const concreteConfigId = (config.constructor as { id?: string }).id;

        if (concreteConfigId !== undefined && concreteConfigId !== ApplicationServiceId.Config) {
            container.setSingleton(concreteConfigId, config);
        }

        if (CliHttpConfigContract.instanceOf(config)) {
            container.setSingleton(ApplicationServiceId.CliHttpConfigContract, config);
        }

        container.setSingleton(ContainerServiceId.Contract, container);
        container.setSingleton(ApplicationServiceId.ApplicationContract, app);

        if (CliApplicationContract.instanceOf(app)) {
            container.setSingleton(ApplicationServiceId.CliApplicationContract, app);
        }

        if (HttpApplicationContract.instanceOf(app)) {
            container.setSingleton(ApplicationServiceId.HttpApplicationContract, app);
        }

        app.publishProviderCallbacks();

        this.loadContainerData(container);
    }

    static loadContainerData(container: ContainerContract): void {
        if (!container.isSingleton(ContainerServiceId.Data)) {
            this.publishContainerData(container);
        }

        const containerData = container.getSingleton<ContainerData>(ContainerServiceId.Data);

        container.setFromData(containerData);
    }

    static publishContainerData(container: ContainerContract): void {
        ContainerServiceProvider.publishData(container);
    }

    static defaultExceptionHandler(): void {
        // Override to register a throwable handler for debug mode.
    }

    static bootstrapThrowableHandler(app: ApplicationContract, container: ContainerContract): void {
        if (app.getDebugMode()) {
            const errorHandler = this.getThrowableHandler();

            container.setSingleton(ThrowableServiceId.HandlerContract, errorHandler);

            (errorHandler.constructor as { enable?: (opts: { displayErrors: boolean }) => void }).enable?.({
                displayErrors: true,
            });
        }
    }

    static getThrowableHandler(): ThrowableHandlerContract {
        return { enable: () => {} };
    }

    static getContainer(): ContainerContract {
        return new Container();
    }
}
