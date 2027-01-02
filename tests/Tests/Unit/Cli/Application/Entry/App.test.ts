/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CliConfig } from '../../../../../../src/Valkyrja/Cli/Application/Data/CliConfig.ts';
import { App } from '../../../../../../src/Valkyrja/Cli/Application/Entry/App.ts';
import { CliServerServiceId } from '../../../../../../src/Valkyrja/Cli/Server/Constant/CliServerServiceId.ts';
import { ThrowableServiceId } from '../../../../../../src/Valkyrja/Throwable/Constant/ThrowableServiceId.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { Valkyrja } from '../../../../../../src/Valkyrja/Cli/Application/Kernel/Valkyrja.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

describe('App', () => {
    // process.argv always leads with the interpreter path; every vector here is shaped as Node
    // really produces it so the entry point's slice is actually exercised.
    const NODE = '/usr/local/bin/node';

    let originalArgv: string[];

    beforeEach(() => {
        originalArgv = process.argv;
    });

    afterEach(() => {
        process.argv = originalArgv;
        vi.restoreAllMocks();
    });

    it('run starts the application and dispatches the input to the handler', () => {
        process.argv = [NODE, 'cli', 'list'];

        const inputHandler = { run: vi.fn() };
        const container = new Container();
        container.setSingleton(CliServerServiceId.InputHandlerContract, inputHandler);
        const app = { getContainer: () => container, getDebugMode: () => false } as unknown as ApplicationContract;
        vi.spyOn(App, 'start').mockReturnValue(app);

        App.run(new CliConfig());

        expect(inputHandler.run).toHaveBeenCalledTimes(1);
    });

    it('run registers the throwable handler in debug mode', () => {
        const container = new Container();
        container.setSingleton(CliServerServiceId.InputHandlerContract, { run: vi.fn() });
        const app = { getContainer: () => container, getDebugMode: () => true } as unknown as ApplicationContract;
        vi.spyOn(App, 'start').mockReturnValue(app);

        App.run(new CliConfig());

        expect(container.isSingleton(ThrowableServiceId.HandlerContract)).toBe(true);
    });

    it('getInput uses the config defaults when no args are passed', () => {
        process.argv = [];

        const input = App.getInput(new CliConfig());

        expect(input.getCaller()).toBe('valkyrja');
        expect(input.getCommandName()).toBe('list');
        expect(input.getArguments()).toHaveLength(0);
        expect(input.getOptions()).toHaveLength(0);
    });

    it('getInput uses a custom application name', () => {
        process.argv = [];

        // applicationName is the 10th constructor argument
        const config = new CliConfig(
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            'test',
        );

        const input = App.getInput(config);

        expect(input.getCaller()).toBe('test');
        expect(input.getCommandName()).toBe('list');
    });

    it('getInput uses a custom default command name', () => {
        process.argv = [];

        // defaultCommandName is the 11th constructor argument
        const config = new CliConfig(
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            'test',
        );

        const input = App.getInput(config);

        expect(input.getCaller()).toBe('valkyrja');
        expect(input.getCommandName()).toBe('test');
    });

    it('getInput parses the caller, command, arguments, and options from argv', () => {
        process.argv = [NODE, 'cli', 'command', '-t', '-v=value', '--value', '--value2=test', 'argument', 'argument2'];

        const input = App.getInput(new CliConfig());

        expect(input.getCaller()).toBe('cli');
        expect(input.getCommandName()).toBe('command');
        expect(input.getArguments()).toHaveLength(2);
        expect(input.getOptions()).toHaveLength(4);
    });

    it('getInput drops the interpreter path so the script becomes the caller', () => {
        process.argv = [NODE, 'bin/valkyrja', 'app:version'];

        const input = App.getInput(new CliConfig());

        expect(input.getCaller()).toBe('bin/valkyrja');
        expect(input.getCommandName()).toBe('app:version');
        expect(input.getArguments()).toHaveLength(0);
    });

    it('getInput falls back to the default command name when only the script is spelled', () => {
        process.argv = [NODE, 'bin/valkyrja'];

        const input = App.getInput(new CliConfig());

        expect(input.getCaller()).toBe('bin/valkyrja');
        expect(input.getCommandName()).toBe('list');
    });

    it('getApplication builds the Cli application with the given container', () => {
        const container = new Container();

        const app = App.getApplication(container, new CliConfig());

        expect(app).toBeInstanceOf(Valkyrja);
        expect(app.getContainer()).toBe(container);
    });

    it('app binds the application and the config under both contracts', () => {
        const config = new CliConfig();

        const app = App.app(config);
        const container = app.getContainer();

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(CliApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(ApplicationServiceId.ConfigContract)).toBe(config);
        expect(container.getSingleton(CliApplicationServiceId.CliConfigContract)).toBe(config);
    });

    it('bindConfig binds a config of another protocol under the shared contract only', () => {
        const container = new Container();
        const config = new Config();

        App.bindConfig(config, container);

        expect(container.getSingleton(ApplicationServiceId.ConfigContract)).toBe(config);
        expect(container.has(CliApplicationServiceId.CliConfigContract)).toBe(false);
    });

    it('bindApplication binds an application of another protocol under the shared contract only', () => {
        const container = new Container();
        const app = { getContainer: () => container } as unknown as ApplicationContract;

        App.bindApplication(app, container);

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.has(CliApplicationServiceId.ApplicationContract)).toBe(false);
    });
});
