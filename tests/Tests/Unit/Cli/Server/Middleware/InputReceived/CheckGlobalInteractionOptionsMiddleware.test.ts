/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliInteractionConfig } from '../../../../../../../src/Valkyrja/Cli/Interaction/Data/CliInteractionConfig.ts';
import { Input } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Option } from '../../../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { CheckGlobalInteractionOptionsMiddleware } from '../../../../../../../src/Valkyrja/Cli/Server/Middleware/InputReceived/CheckGlobalInteractionOptionsMiddleware.ts';
import { InputReceivedHandler } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/InputReceivedHandler.ts';
import { OptionName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionName.ts';
import { OptionShortName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionShortName.ts';

import { InteractionVectorFixture } from '../../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { InputContract } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { InputReceivedHandlerContract } from '../../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';
import type { InputVectorContract } from '../../../../../Fixtures/Cli/Vector/Contract/InputVectorContract.ts';

const handler = { inputReceived: (input: InputContract): InputContract => input } as InputReceivedHandlerContract;

function make(config: CliInteractionConfig): CheckGlobalInteractionOptionsMiddleware {
    return new CheckGlobalInteractionOptionsMiddleware(config, 'no-interaction', 'N', 'quiet', 'q', 'silent', 's');
}

describe('CheckGlobalInteractionOptionsMiddleware', () => {
    it('toggles config flags from the matching options', () => {
        const config = new CliInteractionConfig();
        make(config).inputReceived(
            new Input('cli', 'build').withOptions(new Option('N'), new Option('quiet'), new Option('s')),
            handler,
        );

        expect(config.isInteractive).toBe(false);
        expect(config.isQuiet).toBe(true);
        expect(config.isSilent).toBe(true);
    });

    it('leaves the config untouched without options', () => {
        const config = new CliInteractionConfig();
        make(config).inputReceived(new Input('cli', 'build'), handler);

        expect(config.isInteractive).toBe(true);
        expect(config.isQuiet).toBe(false);
        expect(config.isSilent).toBe(false);
    });

    it.for(
        VectorLoaderFixture.provide(
            'cli.server.middleware.input-received.check-global-interaction-options-middleware.input-received',
        ),
    )('input-received: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const config = new CliInteractionConfig();
            new CheckGlobalInteractionOptionsMiddleware(
                config,
                OptionName.NO_INTERACTION,
                OptionShortName.NO_INTERACTION,
                OptionName.QUIET,
                OptionShortName.QUIET,
                OptionName.SILENT,
                OptionShortName.SILENT,
            ).inputReceived(
                InteractionVectorFixture.createInput(input as InputVectorContract),
                new InputReceivedHandler(),
            );
            return { isInteractive: config.isInteractive, isQuiet: config.isQuiet, isSilent: config.isSilent };
        });
    });
});
