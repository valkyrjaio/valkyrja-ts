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
import { ApplicationInvalidTimezoneIdException } from '../../Throwable/Exception/ApplicationInvalidTimezoneIdException.ts';
import { ThrowableServiceId } from '../../../Throwable/Constant/ThrowableServiceId.ts';

import type { ApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';
import type { ConfigContract } from '../../Data/Contract/ConfigContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ContainerData } from '../../../Container/Data/ContainerData.ts';
import type { ThrowableHandlerContract } from '../../../Throwable/Handler/Contract/ThrowableHandlerContract.ts';

let appStartTime: number | undefined;

// TypeScript has no abstract static method, so start() and app() require an entry class that
// declares getApplication(). The compiler rejects a call on a class that does not.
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
        this.bootstrapTimezone(config.timezone);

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

    /**
     * Set the default timezone of the process.
     *
     * @throws ApplicationInvalidTimezoneIdException when the timezone id does not exist
     */
    static bootstrapTimezone(timezone: string): void {
        process.env['TZ'] = this.getTimezoneId(timezone);
    }

    /**
     * Get the timezone id in the spelling that the runtime uses.
     *
     * @throws ApplicationInvalidTimezoneIdException when the timezone id does not exist
     */
    static getTimezoneId(timezone: string): string {
        // Intl accepts an offset such as +02:00, and the TZ variable does not.
        if (/^[+-]/.test(timezone)) {
            throw new ApplicationInvalidTimezoneIdException(timezone);
        }

        try {
            return new Intl.DateTimeFormat('en-US', { timeZone: timezone }).resolvedOptions().timeZone;
        } catch (error) {
            throw new ApplicationInvalidTimezoneIdException(timezone, { cause: error });
        }
    }

    static app<T extends ApplicationContract>(this: ProtocolApp<T>, config: ConfigContract): T {
        const container = this.getContainer();
        const app = this.getApplication(container, config);

        this.bootstrapServices(app, container, config);

        return app;
    }

    static bootstrapServices(app: ApplicationContract, container: ContainerContract, config: ConfigContract): void {
        this.bindConfig(config, container);
        container.setSingleton(ContainerServiceId.Contract, container);
        this.bindApplication(app, container);

        app.publishProviderCallbacks();

        this.loadContainerData(container);
    }

    /**
     * Bind the config to the container.
     */
    static bindConfig(config: ConfigContract, container: ContainerContract): void {
        container.setSingleton(ApplicationServiceId.ConfigContract, config);
        container.setSingleton(ApplicationServiceId.Config, config);

        const concreteConfigId = (config.constructor as { id?: string }).id;

        if (concreteConfigId !== undefined && concreteConfigId !== ApplicationServiceId.Config) {
            container.setSingleton(concreteConfigId, config);
        }
    }

    /**
     * Bind the application to the container.
     */
    static bindApplication(app: ApplicationContract, container: ContainerContract): void {
        container.setSingleton(ApplicationServiceId.ApplicationContract, app);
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

            errorHandler.enable({ displayErrors: true });
        }
    }

    static getThrowableHandler(): ThrowableHandlerContract {
        return { enable: () => {} };
    }

    static getContainer(): ContainerContract {
        return new Container();
    }
}
