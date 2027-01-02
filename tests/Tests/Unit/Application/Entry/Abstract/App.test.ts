/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { Directory } from '../../../../../../src/Valkyrja/Application/Directory/Directory.ts';
import { AppFixture } from '../../../../Fixtures/Application/Entry/AppFixture.ts';
import { ValkyrjaFixture } from '../../../../Fixtures/Application/Kernel/ValkyrjaFixture.ts';
import { ApplicationInvalidTimezoneIdException } from '../../../../../../src/Valkyrja/Application/Throwable/Exception/ApplicationInvalidTimezoneIdException.ts';
import { ThrowableServiceId } from '../../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ContainerData } from '../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ContainerServiceId } from '../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { HttpApplicationServiceId } from '../../../../../../src/Valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';
import { ConfigVectorFixture } from '../../../../Fixtures/Application/Vector/ConfigVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { BootVectorInputContract } from '../../../../Fixtures/Application/Vector/Contract/BootVectorInputContract.ts';
import type { ConfigVectorInputContract } from '../../../../Fixtures/Application/Vector/Contract/ConfigVectorInputContract.ts';

import type { ContainerContract } from '../../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ThrowableHandlerContract } from '../../../../../../src/Valkyrja/Throwable/Handler/Contract/ThrowableHandlerContract.ts';

const CALLBACK_SERVICE = 'CallbackService';

/**
 * Report whether an id has a binding that resolves to an object.
 */
function resolvesTo(container: ContainerContract, id: string, object: unknown): boolean {
    return container.has(id) && container.getSingleton(id) === object;
}

/**
 * Boot the application that a vector describes, and project its state after the boot.
 */
function boot(
    input: BootVectorInputContract,
    call: (app: typeof AppFixture, config: Config) => ApplicationContract,
): Record<string, unknown> {
    if (input.config !== 'config') {
        throw new VectorDefectException(`The test builds no config \`${input.config}\``);
    }

    let callbackCalls = 0;
    let defaultExceptionHandlerCalls = 0;
    // The service proves that the boot loaded the data of the callback.
    const callbackData = new ContainerData({ services: { [CALLBACK_SERVICE]: () => ({}) } });
    const callbacks: Record<string, (app: ApplicationContract) => void> = {
        record: (): void => {
            callbackCalls++;
        },
        'publish-container-data': (app): void => {
            app.getContainer().setSingleton(ContainerServiceId.Data, callbackData);
        },
    };

    class RecordingAppFixture extends AppFixture {
        static override defaultExceptionHandler(): void {
            defaultExceptionHandlerCalls++;
        }
    }

    const config = new ConfigVectorFixture(
        input.args ?? {},
        input.callbacks?.map((name) => {
            const callback = callbacks[name];

            if (callback === undefined) {
                throw new VectorDefectException(`The test has no callback \`${name}\``);
            }

            return callback;
        }),
    ).config;

    if (input.processTimezone !== undefined) {
        vi.stubEnv('TZ', input.processTimezone);
    }

    const app = call(RecordingAppFixture, config);
    const container = app.getContainer();

    return {
        configContract: resolvesTo(container, ApplicationServiceId.ConfigContract, config),
        configClass: resolvesTo(container, ApplicationServiceId.Config, config),
        containerContract: resolvesTo(container, ContainerServiceId.Contract, container),
        applicationContract: resolvesTo(container, ApplicationServiceId.ApplicationContract, app),
        httpConfigContract: resolvesTo(container, HttpApplicationServiceId.HttpConfigContract, config),
        cliConfigContract: resolvesTo(container, CliApplicationServiceId.CliConfigContract, config),
        // The field is false in a port that does not have the contract.
        grpcConfigContract: false,
        queueConfigContract: false,
        basePath: Directory.basePath,
        defaultTimezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
        defaultExceptionHandlerCalled: defaultExceptionHandlerCalls > 0,
        callbackCalls,
        containerDataFromCallback: container.isService(CALLBACK_SERVICE),
    };
}

describe('App', () => {
    const withTimezone = (timezone: string): Config =>
        new Config('App', process.cwd(), undefined, undefined, undefined, timezone);

    const originalBasePath = Directory.basePath;

    beforeEach(() => {
        vi.stubEnv('TZ', 'Asia/Tokyo');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        Directory.basePath = originalBasePath;
    });

    it.each([
        ['America/Denver', 'America/Denver'],
        ['america/denver', 'America/Denver'],
        ['America/Port-au-Prince', 'America/Port-au-Prince'],
        ['UTC', 'UTC'],
    ])('start sets the timezone %s', (timezone, expected) => {
        AppFixture.start(withTimezone(timezone));

        expect(process.env['TZ']).toBe(expected);
        expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(expected);
    });

    it.each(['Not/AZone', '', '+02:00', '-02:00'])('start throws for the timezone "%s"', (timezone) => {
        const start = (): unknown => AppFixture.start(withTimezone(timezone));

        expect(start).toThrow(ApplicationInvalidTimezoneIdException);
        expect(start).toThrow(`Timezone id \`${timezone}\` does not exist.`);
        expect(process.env['TZ']).toBe('Asia/Tokyo');
    });

    it('start keeps the error of the runtime as the cause', () => {
        let thrown: unknown;

        try {
            AppFixture.start(withTimezone('Not/AZone'));
        } catch (error) {
            thrown = error;
        }

        expect(thrown).toBeInstanceOf(ApplicationInvalidTimezoneIdException);
        expect((thrown as Error).cause).toBeInstanceOf(RangeError);
    });

    it('app does not set the timezone', () => {
        AppFixture.app(withTimezone('America/Denver'));

        expect(process.env['TZ']).toBe('Asia/Tokyo');
    });

    it('directory sets the base path', () => {
        AppFixture.directory('/tmp/valkyrja-app-test');

        expect(Directory.basePath).toBe('/tmp/valkyrja-app-test');
    });

    it('appStart records a start time and is idempotent', () => {
        expect(() => {
            AppFixture.appStart();
            AppFixture.appStart();
        }).not.toThrow();
    });

    it('getContainer returns a new container', () => {
        expect(AppFixture.getContainer()).toBeInstanceOf(Container);
    });

    it('getApplication returns a Valkyrja using the given container', () => {
        const container = new Container();

        const app = AppFixture.getApplication(container, new Config());

        expect(app).toBeInstanceOf(ValkyrjaFixture);
        expect(app.getContainer()).toBe(container);
    });

    it('getThrowableHandler returns an enableable handler', () => {
        const handler = AppFixture.getThrowableHandler();

        expect(() => {
            handler.enable({ displayErrors: true });
        }).not.toThrow();
    });

    it('defaultExceptionHandler does not throw', () => {
        expect(() => {
            AppFixture.defaultExceptionHandler();
        }).not.toThrow();
    });

    it('loads the container data that is already a singleton', () => {
        const service = {};
        const container = new Container();
        container.setSingleton(ContainerServiceId.Data, new ContainerData({ services: { service: () => service } }));

        AppFixture.loadContainerData(container);

        expect(container.get('service')).toBe(service);
    });

    it('skips publishing container data when it is already a singleton', () => {
        const container = new Container();
        container.setSingleton(ContainerServiceId.Data, new ContainerData());

        // Data is already a singleton, so publishContainerData is skipped.
        expect(() => {
            AppFixture.loadContainerData(container);
        }).not.toThrow();
    });

    it('app bootstraps an application and registers the config', () => {
        const config = new Config();

        const app = AppFixture.app(config);

        expect(app).toBeInstanceOf(ValkyrjaFixture);
        expect(app.getContainer().getSingleton(ApplicationServiceId.Config)).toBe(config);
    });

    it('app registers the config under the id of its class as well', () => {
        class ConfigWithId extends Config {
            static readonly id = 'App.Data.ConfigContract';
        }
        const config = new ConfigWithId();

        const container = AppFixture.app(config).getContainer();

        expect(container.getSingleton('App.Data.ConfigContract')).toBe(config);
        expect(container.getSingleton(ApplicationServiceId.ConfigContract)).toBe(config);
    });

    it('start bootstraps the application without debug mode', () => {
        const app = AppFixture.start(new Config());

        expect(app).toBeInstanceOf(ValkyrjaFixture);
    });

    it('start invokes the default exception handler in debug mode', () => {
        const config = new Config('App', process.cwd(), undefined, undefined, true);

        const app = AppFixture.start(config);

        expect(app).toBeInstanceOf(ValkyrjaFixture);
        expect(app.getDebugMode()).toBe(true);
    });

    it('bootstrapThrowableHandler registers a handler when debug mode is enabled', () => {
        const container = new Container();
        const app = { getDebugMode: (): boolean => true } as unknown as ApplicationContract;

        AppFixture.bootstrapThrowableHandler(app, container);

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('bootstrapThrowableHandler enables the handler of the application, and displays errors', () => {
        const handler = { enable: vi.fn() };
        const container = new Container();
        const app = { getDebugMode: (): boolean => true } as unknown as ApplicationContract;
        class AppWithHandler extends AppFixture {
            static override getThrowableHandler(): ThrowableHandlerContract {
                return handler;
            }
        }

        AppWithHandler.bootstrapThrowableHandler(app, container);

        expect(container.getSingleton(ThrowableServiceId.HandlerContract)).toBe(handler);
        expect(handler.enable).toHaveBeenCalledExactlyOnceWith({ displayErrors: true });
    });

    it('bootstrapThrowableHandler does nothing when debug mode is disabled', () => {
        const container = new Container();
        const app = { getDebugMode: (): boolean => false } as unknown as ApplicationContract;

        AppFixture.bootstrapThrowableHandler(app, container);

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(false);
    });

    it.for(VectorLoaderFixture.provide('application.entry.abstract.app.start'))(
        'application.entry.abstract.app.start: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return boot(input as BootVectorInputContract, (app, config) => app.start(config));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.entry.abstract.app.app'))(
        'application.entry.abstract.app.app: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { defaultTimezone } = boot(input as BootVectorInputContract, (app, config) => app.app(config));

                return { defaultTimezone };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.entry.abstract.app.bootstrap-throwable-handler'))(
        'application.entry.abstract.app.bootstrap-throwable-handler: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const handler = { enable: vi.fn() };

                class HandlerAppFixture extends AppFixture {
                    static override getThrowableHandler(): ThrowableHandlerContract {
                        return handler;
                    }
                }

                const container = new Container();
                const config = new ConfigVectorFixture(input as ConfigVectorInputContract).config;

                HandlerAppFixture.bootstrapThrowableHandler(
                    HandlerAppFixture.getApplication(container, config),
                    container,
                );

                return { throwableHandlerBound: resolvesTo(container, ThrowableServiceId.HandlerContract, handler) };
            });
        },
    );
});
