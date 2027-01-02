/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Answer } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Answer.ts';
import { Message } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { Output } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { CliInteractionExpectedQuestionOutputException } from '../../../../../../src/Valkyrja/Cli/Interaction/Throwable/Exception/CliInteractionExpectedQuestionOutputException.ts';
import { QuestionWriter } from '../../../../../../src/Valkyrja/Cli/Interaction/Writer/QuestionWriter.ts';
import { Question } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Question.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { AnswerContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Contract/AnswerContract.ts';
import type { QuestionContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Contract/QuestionContract.ts';
import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { AnswerVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/AnswerVectorContract.ts';
import type { OutputVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/OutputVectorContract.ts';

const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

afterEach(() => {
    stdoutSpy.mockClear();
});

interface StubOptions {
    answer: AnswerContract;
    callable: (output: OutputContract, answer: AnswerContract) => OutputContract;
    ask?: () => AnswerContract;
}

function stubQuestion(options: StubOptions): QuestionContract {
    return {
        ask: vi.fn(options.ask ?? (() => options.answer)),
        getAnswer: () => options.answer,
        getCallable: () => options.callable,
        getText: () => 'Continue?',
        getFormattedText: () => 'Continue?',
    } as unknown as QuestionContract;
}

describe('QuestionWriter', () => {
    it('only writes questions', () => {
        const writer = new QuestionWriter();

        expect(writer.shouldWriteMessage(stubQuestion({ answer: new Answer('yes'), callable: (o) => o }))).toBe(true);
        expect(writer.shouldWriteMessage(new Message('plain'))).toBe(false);
    });

    it('throws when asked to write a non-question', () => {
        expect(() => new QuestionWriter().write(new Output(), new Message('plain'))).toThrow(
            CliInteractionExpectedQuestionOutputException,
        );
    });

    it('writes the question, the allowed responses, the default and the answer', () => {
        const answer = new Answer('yes', null, false, 'You answered: `%s`', null, ['no']);

        new QuestionWriter().write(new Output(false), stubQuestion({ answer, callable: (output) => output }));

        expect(stdoutSpy.mock.calls.map(([text]) => String(text)).join('')).toBe(
            'Continue? (`no` or `yes`) [default: "\u001b[33myes\u001b[39m"]:\n> You answered: `yes`\n',
        );
    });

    it.each([
        ['quiet', new Output(true, true)],
        ['silent', new Output(true, false, true)],
    ])('uses the default answer when the output is interactive and %s', (_level, output) => {
        const callable = vi.fn((written: OutputContract) => written);
        const answer = new Answer('yes');
        const question = stubQuestion({ answer, callable });

        new QuestionWriter().write(output, question);

        expect(question.ask).not.toHaveBeenCalled();
        expect(callable).toHaveBeenCalledWith(expect.anything(), answer);
    });

    it('uses the default answer when the output is not interactive', () => {
        const callable = vi.fn((output: OutputContract) => output);
        const answer = new Answer('yes');
        const question = stubQuestion({ answer, callable });

        const output = new Output(false);
        new QuestionWriter().write(output, question);

        expect(question.ask).not.toHaveBeenCalled();
        expect(callable).toHaveBeenCalledTimes(1);
    });

    it('omits the allowed-responses list when there are none', () => {
        const callable = vi.fn((output: OutputContract) => output);
        // A real answer whose allowed-responses list is empty (the public constructor always keeps
        // at least the default, so override the accessor to exercise the empty branch).
        class EmptyAnswer extends Answer {
            override getAllowedResponses(): string[] {
                return [];
            }
        }
        const question = stubQuestion({ answer: new EmptyAnswer('yes'), callable });

        new QuestionWriter().write(new Output(false), question);

        expect(callable).toHaveBeenCalledTimes(1);
    });

    it('asks the user and accepts a valid response when interactive', () => {
        const callable = vi.fn((output: OutputContract) => output);
        const answer = new Answer('yes');
        const validResponse = answer.withUserResponse('yes');
        const question = stubQuestion({
            answer,
            callable,
            ask: () => validResponse,
        });

        const output = new Output(true);
        new QuestionWriter().write(output, question);

        expect(question.ask).toHaveBeenCalledTimes(1);
        expect(callable).toHaveBeenCalledTimes(1);
    });

    it('re-asks until the response is valid', () => {
        const callable = vi.fn((output: OutputContract) => output);
        const answer = new Answer('yes');
        const invalidResponse = answer.withUserResponse('nope');
        const validResponse = answer.withUserResponse('yes');
        const ask = vi.fn<() => AnswerContract>();
        ask.mockReturnValueOnce(invalidResponse).mockReturnValueOnce(validResponse);
        const question = stubQuestion({ answer, callable, ask });

        const output = new Output(true);
        new QuestionWriter().write(output, question);

        expect(ask).toHaveBeenCalledTimes(2);
        expect(callable).toHaveBeenCalledTimes(1);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.writer.question-writer.should-write-message'))(
        'should-write-message: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new QuestionWriter().shouldWriteMessage(
                    (input as { message: string }).message === 'question'
                        ? new Question('Proceed?', (output) => output, new Answer('no'))
                        : new Message('message'),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.writer.question-writer.write'))(
        'write: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as AnswerVectorContract & OutputVectorContract & { question: string };
                let callbackResponse: string | null = null;
                const question = new Question(
                    vector.question,
                    (output, answer) => {
                        callbackResponse = answer.getUserResponse();
                        return output;
                    },
                    InteractionVectorFixture.createAnswer(vector),
                );
                // A writer that asks here by mistake gets an answer that no case expects.
                vi.spyOn(question, 'ask').mockImplementation(() => question.getAnswer().withUserResponse('yes'));
                new QuestionWriter().write(
                    new Output(...InteractionVectorFixture.getOutputArguments(vector)),
                    question,
                );
                return { callbackResponse };
            });
        },
    );
});
