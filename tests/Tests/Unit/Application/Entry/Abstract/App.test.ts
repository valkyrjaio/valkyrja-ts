/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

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

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ThrowableHandlerContract } from '../../../../../../src/Valkyrja/Throwable/Handler/Contract/ThrowableHandlerContract.ts';

describe('App', () => {
    const withTimezone = (timezone: string): Config =>
        new Config('App', process.cwd(), undefined, undefined, undefined, timezone);

    beforeEach(() => {
        vi.stubEnv('TZ', 'Asia/Tokyo');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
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
});
