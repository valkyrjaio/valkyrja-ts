/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { PassThrough } from 'node:stream';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Message } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { SuccessMessage } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/SuccessMessage.ts';
import { StreamOutput } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/StreamOutput.ts';
import { CliInteractionStreamWriteException } from '../../../../../../src/Valkyrja/Cli/Interaction/Throwable/Exception/CliInteractionStreamWriteException.ts';
import { CliInteractionUnwritableStreamException } from '../../../../../../src/Valkyrja/Cli/Interaction/Throwable/Exception/CliInteractionUnwritableStreamException.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/OutputVectorContract.ts';

const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

afterEach(() => stdoutSpy.mockClear());

describe('StreamOutput', () => {
    it('is interactive by default', () => {
        expect(new StreamOutput(new PassThrough()).isInteractive()).toBe(true);
    });

    it('exposes and clones its stream', () => {
        const stream = new PassThrough();
        const output = new StreamOutput(stream);

        expect(output.getStream()).toBe(stream);

        const other = new PassThrough();
        expect(output.withStream(other).getStream()).toBe(other);
    });

    it('gives a copy made by withStream its own written list', () => {
        const output = new StreamOutput(new PassThrough());

        output.withStream(new PassThrough()).writeMessage(new Message('hello'));

        // The copy wrote, and this output holds no record of that write.
        expect(output.hasWrittenMessage()).toBe(false);
    });

    it('writes the formatted text to the stream and not to stdout', () => {
        const stream = new PassThrough();

        new StreamOutput(stream).writeMessage(new SuccessMessage('hello'));

        expect((stream.read() as Buffer).toString()).toBe('\u001b[97;42mhello\u001b[39;49m');
        expect(stdoutSpy).not.toHaveBeenCalled();
    });

    it('appends each message to the stream', () => {
        const stream = new PassThrough();
        const output = new StreamOutput(stream);

        output.writeMessage(new Message('first'));
        output.writeMessage(new Message('second'));

        expect((stream.read() as Buffer).toString()).toBe('firstsecond');
    });

    it('refuses a stream that has ended', () => {
        const stream = new PassThrough();
        stream.end();

        expect(() => new StreamOutput(stream).writeMessage(new Message('late'))).toThrow(
            new CliInteractionUnwritableStreamException('The stream is closed'),
        );
    });

    it('reports a throwable of the stream with its cause', () => {
        const cause = new Error('The disk is full');
        const stream = new PassThrough();
        vi.spyOn(stream, 'write').mockImplementation(() => {
            throw cause;
        });

        expect(() => new StreamOutput(stream).writeMessage(new Message('hello'))).toThrow(
            new CliInteractionStreamWriteException('Unable to write to the stream', { cause }),
        );
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.output.stream-output.write-messages'))(
        'write-messages: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as OutputVectorContract & { stream: 'writable' | 'closed' };
                const stream = new PassThrough();
                if (vector.stream === 'closed') {
                    stream.destroy();
                }
                const output = InteractionVectorFixture.writeMessages(
                    new StreamOutput(stream, ...InteractionVectorFixture.getOutputArguments(vector)),
                );
                return {
                    streamAfter: (stream.read() as Buffer | null)?.toString('utf8') ?? '',
                    written: InteractionVectorFixture.projectMessages(output.getWrittenMessages()),
                };
            });
        },
    );
});
