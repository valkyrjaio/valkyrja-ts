/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { CliConfig } from '../../../../../../src/Valkyrja/Cli/Application/Data/CliConfig.ts';
import { CliInteractionServiceId } from '../../../../../../src/Valkyrja/Cli/Interaction/Constant/CliInteractionServiceId.ts';
import { CliInteractionConfig } from '../../../../../../src/Valkyrja/Cli/Interaction/Data/CliInteractionConfig.ts';
import { Input } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Option } from '../../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { OutputFactory } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { CliMiddlewareServiceId } from '../../../../../../src/Valkyrja/Cli/Middleware/Constant/CliMiddlewareServiceId.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { CliRoutingServiceId } from '../../../../../../src/Valkyrja/Cli/Routing/Constant/CliRoutingServiceId.ts';
import { Route } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { HelpCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/HelpCommand.ts';
import { ListBashCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/ListBashCommand.ts';
import { ListCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/ListCommand.ts';
import { VersionCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/VersionCommand.ts';
import { CliServerServiceId } from '../../../../../../src/Valkyrja/Cli/Server/Constant/CliServerServiceId.ts';
import { InputHandler } from '../../../../../../src/Valkyrja/Cli/Server/Handler/InputHandler.ts';
import { CheckForHelpOptionsMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/InputReceived/CheckForHelpOptionsMiddleware.ts';
import { CheckForVersionOptionsMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/InputReceived/CheckForVersionOptionsMiddleware.ts';
import { CheckGlobalInteractionOptionsMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/InputReceived/CheckGlobalInteractionOptionsMiddleware.ts';
import { CheckCommandForTypoMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/RouteNotMatched/CheckCommandForTypoMiddleware.ts';
import { LogThrowableCaughtMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/ThrowableCaught/LogThrowableCaughtMiddleware.ts';
import { OutputThrowableCaughtMiddleware } from '../../../../../../src/Valkyrja/Cli/Server/Middleware/ThrowableCaught/OutputThrowableCaughtMiddleware.ts';
import { CliServerServiceProvider } from '../../../../../../src/Valkyrja/Cli/Server/Provider/CliServerServiceProvider.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { LoggerContractId } from '../../../../../../src/Valkyrja/Log/Logger/Contract/LoggerContract.ts';

import type { InputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { InputReceivedHandlerContract } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';
import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

const handler = (): OutputContract => new OutputFactory().createOutput();

function fullContainer(config: object = { namespace: 'App' }): Container {
    const container = new Container();
    container.setSingleton(ApplicationServiceId.ConfigContract, config);
    container.setSingleton(CliApplicationServiceId.CliConfigContract, new CliConfig());
    container.setSingleton(CliRoutingServiceId.RouterContract, {});
    container.setSingleton(CliRoutingServiceId.RouteContract, new Route('build', 'd', handler));
    container.setSingleton(CliRoutingServiceId.RouteCollectionContract, new RouteCollection());
    container.setSingleton(CliInteractionServiceId.OutputFactoryContract, new OutputFactory());
    container.setSingleton(CliInteractionServiceId.CliInteractionConfigContract, new CliInteractionConfig());
    container.setSingleton(CliMiddlewareServiceId.InputReceivedHandlerContract, {});
    container.setSingleton(CliMiddlewareServiceId.ThrowableCaughtHandlerContract, {});
    container.setSingleton(CliMiddlewareServiceId.ProcessExitingHandlerContract, {});
    container.setSingleton(LoggerContractId, { throwable: () => {} });

    return container;
}

const renamedHelp = { helpCommandName: 'assist', helpOptionName: 'aid', helpOptionShortName: 'A' };
const renamedVersion = { versionCommandName: 'about', versionOptionName: 'release', versionOptionShortName: 'R' };
const renamedNoInteraction = { noInteractionOptionName: 'batch', noInteractionOptionShortName: 'B' };
const renamedQuiet = { quietOptionName: 'hush', quietOptionShortName: 'H' };
const renamedSilent = { silentOptionName: 'mute', silentOptionShortName: 'M' };

describe('CliServerServiceProvider', () => {
    it('publishes all eleven server ids', () => {
        expect(Object.keys(new CliServerServiceProvider().publishers())).toHaveLength(11);
    });

    it.each([
        [CliServerServiceProvider.publishInputHandler, CliServerServiceId.InputHandlerContract, InputHandler],
        [CliServerServiceProvider.publishHelpCommand, CliServerServiceId.HelpCommand, HelpCommand],
        [CliServerServiceProvider.publishListBashCommand, CliServerServiceId.ListBashCommand, ListBashCommand],
        [CliServerServiceProvider.publishListCommand, CliServerServiceId.ListCommand, ListCommand],
        [CliServerServiceProvider.publishVersionCommand, CliServerServiceId.VersionCommand, VersionCommand],
        [
            CliServerServiceProvider.publishLogThrowableCaughtMiddleware,
            CliServerServiceId.LogThrowableCaughtMiddleware,
            LogThrowableCaughtMiddleware,
        ],
        [
            CliServerServiceProvider.publishOutputThrowableCaughtMiddleware,
            CliServerServiceId.OutputThrowableCaughtMiddleware,
            OutputThrowableCaughtMiddleware,
        ],
        [
            CliServerServiceProvider.publishCheckCommandForTypoMiddleware,
            CliServerServiceId.CheckCommandForTypoMiddleware,
            CheckCommandForTypoMiddleware,
        ],
    ])('registers a singleton', (publish, id, Expected) => {
        const container = fullContainer();

        publish(container);

        expect(container.getSingleton(id)).toBeInstanceOf(Expected);
    });

    it('uses default option names when the config does not customize them', () => {
        const container = fullContainer();

        CliServerServiceProvider.publishCheckForHelpOptionsMiddleware(container);
        CliServerServiceProvider.publishCheckForVersionOptionsMiddleware(container);
        CliServerServiceProvider.publishCheckGlobalInteractionOptionsMiddleware(container);

        expect(container.getSingleton(CliServerServiceId.CheckForHelpOptionsMiddleware)).toBeInstanceOf(
            CheckForHelpOptionsMiddleware,
        );
        expect(container.getSingleton(CliServerServiceId.CheckForVersionOptionsMiddleware)).toBeInstanceOf(
            CheckForVersionOptionsMiddleware,
        );
        expect(container.getSingleton(CliServerServiceId.CheckGlobalInteractionOptionsMiddleware)).toBeInstanceOf(
            CheckGlobalInteractionOptionsMiddleware,
        );
    });

    it('reads custom option names from a rich config', () => {
        const container = fullContainer({
            namespace: 'App',
            helpCommandName: 'help',
            helpOptionName: 'help',
            helpOptionShortName: 'h',
            versionCommandName: 'version',
            versionOptionName: 'version',
            versionOptionShortName: 'v',
            noInteractionOptionName: 'no-interaction',
            noInteractionOptionShortName: 'N',
            quietOptionName: 'quiet',
            quietOptionShortName: 'q',
            silentOptionName: 'silent',
            silentOptionShortName: 's',
        });

        CliServerServiceProvider.publishCheckForHelpOptionsMiddleware(container);
        CliServerServiceProvider.publishCheckForVersionOptionsMiddleware(container);
        CliServerServiceProvider.publishCheckGlobalInteractionOptionsMiddleware(container);

        expect(container.getSingleton(CliServerServiceId.CheckForHelpOptionsMiddleware)).toBeInstanceOf(
            CheckForHelpOptionsMiddleware,
        );
        expect(container.getSingleton(CliServerServiceId.CheckForVersionOptionsMiddleware)).toBeInstanceOf(
            CheckForVersionOptionsMiddleware,
        );
        expect(container.getSingleton(CliServerServiceId.CheckGlobalInteractionOptionsMiddleware)).toBeInstanceOf(
            CheckGlobalInteractionOptionsMiddleware,
        );
    });

    const passthrough: InputReceivedHandlerContract = {
        add: () => undefined,
        inputReceived: (input) => input,
    };

    it.each([
        ['the default name', {}, 'help', 'help'],
        ['the default short name', {}, 'h', 'help'],
        ['the configured name', renamedHelp, 'aid', 'assist'],
        ['the configured short name', renamedHelp, 'A', 'assist'],
        ['no name that the config replaced', renamedHelp, 'help', 'build'],
    ])('routes the help option by %s', (_kind, config, option, commandName) => {
        const container = fullContainer(config);
        CliServerServiceProvider.publishCheckForHelpOptionsMiddleware(container);

        const input = container
            .getSingleton<CheckForHelpOptionsMiddleware>(CliServerServiceId.CheckForHelpOptionsMiddleware)
            .inputReceived(new Input('cli', 'build').withOptions(new Option(option)), passthrough);

        expect((input as InputContract).getCommandName()).toBe(commandName);
    });

    it.each([
        ['the default name', {}, 'version', 'version'],
        ['the default short name', {}, 'v', 'version'],
        ['the configured name', renamedVersion, 'release', 'about'],
        ['the configured short name', renamedVersion, 'R', 'about'],
        ['no name that the config replaced', renamedVersion, 'version', 'build'],
    ])('routes the version option by %s', (_kind, config, option, commandName) => {
        const container = fullContainer(config);
        CliServerServiceProvider.publishCheckForVersionOptionsMiddleware(container);

        const input = container
            .getSingleton<CheckForVersionOptionsMiddleware>(CliServerServiceId.CheckForVersionOptionsMiddleware)
            .inputReceived(new Input('cli', 'build').withOptions(new Option(option)), passthrough);

        expect((input as InputContract).getCommandName()).toBe(commandName);
    });

    function levelsAfter(config: object, option: string): object {
        const container = fullContainer(config);
        CliServerServiceProvider.publishCheckGlobalInteractionOptionsMiddleware(container);
        container
            .getSingleton<CheckGlobalInteractionOptionsMiddleware>(
                CliServerServiceId.CheckGlobalInteractionOptionsMiddleware,
            )
            .inputReceived(new Input('cli', 'build').withOptions(new Option(option)), passthrough);
        const { isInteractive, isQuiet, isSilent } = container.getSingleton<CliInteractionConfig>(
            CliInteractionServiceId.CliInteractionConfigContract,
        );

        return { isInteractive, isQuiet, isSilent };
    }

    it.each([
        ['no config', {}, ['no-interaction', 'quiet', 'silent']],
        ['no config', {}, ['N', 'q', 's']],
        ['a renamed no-interaction option', renamedNoInteraction, ['batch', 'quiet', 'silent']],
        ['a renamed no-interaction option', renamedNoInteraction, ['B', 'q', 's']],
        ['a renamed quiet option', renamedQuiet, ['no-interaction', 'hush', 'silent']],
        ['a renamed quiet option', renamedQuiet, ['N', 'H', 's']],
        ['a renamed silent option', renamedSilent, ['no-interaction', 'quiet', 'mute']],
        ['a renamed silent option', renamedSilent, ['N', 'q', 'M']],
    ])('sets each level of the run by its own option, with %s: %j', (_kind, config, options) => {
        const levels = options.map((option) => levelsAfter(config, option));

        expect(levels).toStrictEqual([
            { isInteractive: false, isQuiet: false, isSilent: false },
            { isInteractive: true, isQuiet: true, isSilent: false },
            { isInteractive: true, isQuiet: false, isSilent: true },
        ]);
    });

    it.each([
        [renamedNoInteraction, 'no-interaction'],
        [renamedNoInteraction, 'N'],
        [renamedQuiet, 'quiet'],
        [renamedQuiet, 'q'],
        [renamedSilent, 'silent'],
        [renamedSilent, 's'],
    ])('ignores a name that the config %j replaced: %s', (config, option) => {
        expect(levelsAfter(config, option)).toStrictEqual({ isInteractive: true, isQuiet: false, isSilent: false });
    });
});
