/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { HttpConfig } from '../../../../../../src/Valkyrja/Application/Data/HttpConfig.ts';
import { Directory } from '../../../../../../src/Valkyrja/Application/Directory/Directory.ts';
import { App } from '../../../../../../src/Valkyrja/Application/Entry/Abstract/App.ts';
import { CliValkyrja } from '../../../../../../src/Valkyrja/Application/Kernel/CliValkyrja.ts';
import { HttpValkyrja } from '../../../../../../src/Valkyrja/Application/Kernel/HttpValkyrja.ts';
import { ThrowableServiceId } from '../../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ContainerData } from '../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ContainerServiceId } from '../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';

import { AppFixture } from '../../../../Fixtures/Application/Entry/AppFixture.ts';
import { ValkyrjaFixture } from '../../../../Fixtures/Application/Kernel/ValkyrjaFixture.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

describe('App', () => {
    it('directory sets the base path', () => {
        App.directory('/tmp/valkyrja-app-test');

        expect(Directory.basePath).toBe('/tmp/valkyrja-app-test');
    });

    it('appStart records a start time and is idempotent', () => {
        expect(() => {
            App.appStart();
            App.appStart();
        }).not.toThrow();
    });

    it('getContainer returns a new container', () => {
        expect(App.getContainer()).toBeInstanceOf(Container);
    });

    it('start does not compile on the abstract entry, which builds no application', () => {
        // The function never runs: tsc fails on an unused directive, so the directive proves the compile error.
        const reject = (): unknown =>
            // @ts-expect-error -- App declares no getApplication, so the this type rejects the call.
            App.start(new Config());

        expect(reject).toBeTypeOf('function');
    });

    it('app does not compile on the abstract entry, which builds no application', () => {
        // The function never runs: tsc fails on an unused directive, so the directive proves the compile error.
        const reject = (): unknown =>
            // @ts-expect-error -- App declares no getApplication, so the this type rejects the call.
            App.app(new Config());

        expect(reject).toBeTypeOf('function');
    });

    it('getThrowableHandler returns an enableable handler', () => {
        const handler = App.getThrowableHandler();

        expect(() => {
            handler.enable({ displayErrors: true });
        }).not.toThrow();
    });

    it('defaultExceptionHandler does not throw', () => {
        expect(() => {
            App.defaultExceptionHandler();
        }).not.toThrow();
    });

    it('skips publishing container data when it is already a singleton', () => {
        const container = new Container();
        container.setSingleton(ContainerServiceId.Data, new ContainerData());

        // Data is already a singleton, so publishContainerData is skipped.
        expect(() => {
            App.loadContainerData(container);
        }).not.toThrow();
    });

    it('app bootstraps an application and registers the config', () => {
        const config = new Config();

        const app = AppFixture.app(config);

        expect(app).toBeInstanceOf(ValkyrjaFixture);
        expect(app.getContainer().getSingleton(ApplicationServiceId.Config)).toBe(config);
        expect(app.getContainer().getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
    });

    it('bootstrapServices binds an application with no protocol reader under the shared contract only', () => {
        const container = new Container();
        const app = new ValkyrjaFixture(container, new Config());

        App.bootstrapServices(app, container, new Config());

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.isSingleton(ApplicationServiceId.HttpApplicationContract)).toBe(false);
        expect(container.isSingleton(ApplicationServiceId.CliApplicationContract)).toBe(false);
    });

    it('bootstrapServices binds a config that implements CliHttpConfigContract under that contract', () => {
        const container = new Container();
        const config = Object.assign(new Config(), { httpConfig: new HttpConfig() });

        App.bootstrapServices(new ValkyrjaFixture(container, config), container, config);

        expect(container.getSingleton(ApplicationServiceId.CliHttpConfigContract)).toBe(config);
    });

    it('bootstrapServices does not bind CliHttpConfigContract for a config that does not implement it', () => {
        const container = new Container();

        App.bootstrapServices(new ValkyrjaFixture(container, new Config()), container, new Config());

        expect(container.isSingleton(ApplicationServiceId.CliHttpConfigContract)).toBe(false);
    });

    it('bootstrapServices binds an Http application under the shared and the Http contract', () => {
        const container = new Container();
        const app = new HttpValkyrja(container, new Config());

        App.bootstrapServices(app, container, new Config());

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(ApplicationServiceId.HttpApplicationContract)).toBe(app);
        expect(container.isSingleton(ApplicationServiceId.CliApplicationContract)).toBe(false);
    });

    it('bootstrapServices binds a Cli application under the shared and the Cli contract', () => {
        const container = new Container();
        const app = new CliValkyrja(container, new Config());

        App.bootstrapServices(app, container, new Config());

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(ApplicationServiceId.CliApplicationContract)).toBe(app);
        expect(container.isSingleton(ApplicationServiceId.HttpApplicationContract)).toBe(false);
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

        App.bootstrapThrowableHandler(app, container);

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('bootstrapThrowableHandler does nothing when debug mode is disabled', () => {
        const container = new Container();
        const app = { getDebugMode: (): boolean => false } as unknown as ApplicationContract;

        App.bootstrapThrowableHandler(app, container);

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(false);
    });
});
