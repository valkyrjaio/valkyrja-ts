/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { InputFactory } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Factory/InputFactory.ts';

import { InteractionVectorFixture } from '../../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('InputFactory', () => {
    it.for(VectorLoaderFixture.provide('cli.interaction.input.factory.input-factory.from-globals'))(
        'from-globals: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { applicationName, commandName, caller, args } = input as {
                    applicationName: string;
                    commandName: string;
                    caller?: string;
                    args: string[];
                };
                // The first slot of the arguments of this port is the caller.
                return InteractionVectorFixture.projectInput(
                    InputFactory.fromGlobals(
                        caller === undefined ? args : [caller, ...args],
                        applicationName,
                        commandName,
                    ),
                );
            });
        },
    );
});
