/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Message } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { PlainOutput } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/PlainOutput.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/OutputVectorContract.ts';

const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

afterEach(() => stdoutSpy.mockClear());

describe('PlainOutput', () => {
    it('writes the text, and keeps the angle brackets', () => {
        new PlainOutput().writeMessage(new Message('Usage: run <name> [--force]'));

        expect(stdoutSpy).toHaveBeenCalledWith('Usage: run <name> [--force]');
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.output.plain-output.write-messages'))(
        'write-messages: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as OutputVectorContract;
                stdoutSpy.mockClear();
                const output = InteractionVectorFixture.writeMessages(
                    new PlainOutput(...InteractionVectorFixture.getOutputArguments(vector)),
                    vector.times,
                );
                return {
                    stdout: stdoutSpy.mock.calls.map(([text]) => text).join(''),
                    written: InteractionVectorFixture.projectMessages(output.getWrittenMessages()),
                    unwritten: output.getUnwrittenMessages().length,
                };
            });
        },
    );
});
