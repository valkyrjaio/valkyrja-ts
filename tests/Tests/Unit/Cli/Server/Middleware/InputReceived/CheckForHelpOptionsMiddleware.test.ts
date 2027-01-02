/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Input } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Option } from '../../../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { CheckForHelpOptionsMiddleware } from '../../../../../../../src/Valkyrja/Cli/Server/Middleware/InputReceived/CheckForHelpOptionsMiddleware.ts';
import { InputReceivedHandler } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/InputReceivedHandler.ts';
import { OptionName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionName.ts';
import { OptionShortName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionShortName.ts';
import { CliCommandName } from '../../../../../../../src/Valkyrja/Cli/Server/Constant/CommandName.ts';

import { InteractionVectorFixture } from '../../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { InputContract } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { InputReceivedHandlerContract } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';
import type { InputVectorContract } from '../../../../../Fixtures/Cli/Vector/Contract/InputVectorContract.ts';

function inputHandler(): { handler: InputReceivedHandlerContract; received: () => InputContract } {
    let last: InputContract | undefined;
    const handler = {
        inputReceived: (input: InputContract): InputContract => {
            last = input;

            return input;
        },
    } as unknown as InputReceivedHandlerContract;

    return { handler, received: () => last as InputContract };
}

describe('CheckForHelpOptionsMiddleware', () => {
    it('rewrites the command and records the original when the help option is present', () => {
        const matched = inputHandler();
        new CheckForHelpOptionsMiddleware('help', 'help', 'h').inputReceived(
            new Input('cli', 'build').withOptions(new Option('help')),
            matched.handler,
        );

        expect(matched.received().getCommandName()).toBe('help');
        expect(matched.received().getOption('command')[0]?.getValue()).toBe('build');
    });

    it('leaves the input untouched without the help option', () => {
        const untouched = inputHandler();
        new CheckForHelpOptionsMiddleware('help', 'help', 'h').inputReceived(
            new Input('cli', 'build'),
            untouched.handler,
        );

        expect(untouched.received().getCommandName()).toBe('build');
    });

    it.for(
        VectorLoaderFixture.provide(
            'cli.server.middleware.input-received.check-for-help-options-middleware.input-received',
        ),
    )('input-received: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const middleware = new CheckForHelpOptionsMiddleware(
                CliCommandName.HELP,
                OptionName.HELP,
                OptionShortName.HELP,
            );
            const received = middleware.inputReceived(
                InteractionVectorFixture.createInput(input as InputVectorContract),
                new InputReceivedHandler(),
            );
            return InteractionVectorFixture.projectInput(InteractionVectorFixture.requireInput(received));
        });
    });
});
