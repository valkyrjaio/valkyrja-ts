/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationInfo } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationInfo.ts';
import { CliConfig } from '../../../../../../src/Valkyrja/Cli/Application/Data/CliConfig.ts';
import { CliInteractionConfig } from '../../../../../../src/Valkyrja/Cli/Interaction/Data/CliInteractionConfig.ts';
import { Option } from '../../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { OutputFactory } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { OptionParameter } from '../../../../../../src/Valkyrja/Cli/Routing/Data/OptionParameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { VersionCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/VersionCommand.ts';

import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

const handler = (): OutputContract => new OutputFactory().createOutput();

function textOf(output: OutputContract): string {
    return output
        .getMessages()
        .map((message) => message.getText())
        .join('');
}

describe('VersionCommand', () => {
    it('renders a header with the application version', () => {
        const route = new Route('version', 'desc', handler);
        const output = new VersionCommand(new OutputFactory(new CliInteractionConfig()), new CliConfig(), route).run();

        expect(textOf(output)).toContain('╭── App');
    });

    it.each([
        ['short', '1.2.3'],
        [
            'plain',
            [
                'App v1.2.3',
                `Built on Valkyrja v${ApplicationInfo.VERSION} (date: ${ApplicationInfo.VERSION_BUILD_DATE_TIME})`,
                `Running on Node ${process.version}`,
            ].join('\n'),
        ],
    ])('prints the version without the header for --%s', (name, text) => {
        const route = new Route('version', 'desc', handler).withOptions(
            new OptionParameter(name, 'desc').withOptions(new Option(name)),
        );
        const output = new VersionCommand(
            new OutputFactory(new CliInteractionConfig()),
            new CliConfig('App', '/app', '1.2.3'),
            route,
        ).run();

        expect(textOf(output)).toBe(text);
    });

    it('exposes help text', () => {
        expect(VersionCommand.help().getText()).toContain('version');
    });
});
