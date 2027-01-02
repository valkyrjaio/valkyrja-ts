/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Message } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { Messages } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Messages.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/OutputVectorContract.ts';

describe('Messages', () => {
    it('concatenates the text and formatted text of its children', () => {
        const messages = new Messages(new Message('a'), new Message('b'));

        expect(messages.getText()).toBe('ab');
        expect(messages.getFormattedText()).toBe('ab');
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.message.messages.get-text'))(
        'get-text: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new Messages(
                    ...InteractionVectorFixture.createMessages((input as OutputVectorContract).messages),
                ).getText(),
            );
        },
    );
});
