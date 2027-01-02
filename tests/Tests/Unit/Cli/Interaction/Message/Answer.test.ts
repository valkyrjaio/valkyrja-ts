/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { AnswerContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Contract/AnswerContract.ts';
import { Answer } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Answer.ts';
import { CliInteractionNoValidationCallableException } from '../../../../../../src/Valkyrja/Cli/Interaction/Throwable/Exception/CliInteractionNoValidationCallableException.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { AnswerVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/AnswerVectorContract.ts';

describe('Answer', () => {
    it('defaults the user response to the default response and includes it in allowed responses', () => {
        const answer = new Answer('yes');

        expect(answer.getDefaultResponse()).toBe('yes');
        expect(answer.getUserResponse()).toBe('yes');
        expect(answer.getAllowedResponses()).toContain('yes');
        expect(answer.hasBeenAnswered()).toBe(false);
    });

    it('keeps an explicitly allowed response and adds the default once', () => {
        const answer = new Answer('yes', null, false, 'You answered: `%s`', null, ['no']);

        expect(answer.getAllowedResponses()).toStrictEqual(['no', 'yes']);
    });

    it('renders the text with the user response substituted', () => {
        const answer = new Answer('yes');

        expect(answer.getText()).toBe('You answered: `yes`');
    });

    it.each(['$&', '$1', '$$', "$'", '$`'])('keeps the replacement token %s of a response as it is', (response) => {
        expect(new Answer(response).getText()).toBe(`You answered: \`${response}\``);
    });

    it('withDefaultResponse updates the user response only when unanswered', () => {
        const unanswered = new Answer('yes');
        const updated = unanswered.withDefaultResponse('no');

        expect(updated.getDefaultResponse()).toBe('no');
        expect(updated.getUserResponse()).toBe('no');
        expect(updated.getAllowedResponses()).toContain('no');

        const answered = new Answer('yes').withUserResponse('maybe');
        const keepsResponse = answered.withDefaultResponse('no');

        expect(keepsResponse.getUserResponse()).toBe('maybe');
    });

    it('withAllowedResponses replaces the list but keeps the default response', () => {
        const answer = new Answer('yes');
        const updated = answer.withAllowedResponses('a', 'b');

        expect(updated.getAllowedResponses()).toStrictEqual(['a', 'b', 'yes']);

        const withDefault = answer.withAllowedResponses('yes', 'b');
        expect(withDefault.getAllowedResponses()).toStrictEqual(['yes', 'b']);
    });

    it('withUserResponse marks the answer as answered', () => {
        const answer = new Answer('yes').withUserResponse('no');

        expect(answer.getUserResponse()).toBe('no');
        expect(answer.hasBeenAnswered()).toBe(true);
    });

    it('manages the validation callable', () => {
        const answer = new Answer('yes');

        expect(answer.hasValidationCallable()).toBe(false);
        expect(() => answer.getValidationCallable()).toThrow(CliInteractionNoValidationCallableException);

        const withCallable = answer.withValidationCallable((response) => response === 'yes');
        expect(withCallable.hasValidationCallable()).toBe(true);
        expect(withCallable.getValidationCallable()('yes')).toBe(true);

        const withoutCallable = withCallable.withoutValidationCallable();
        expect(withoutCallable.hasValidationCallable()).toBe(false);
    });

    it('withHasBeenAnswered toggles the answered flag', () => {
        const answer = new Answer('yes').withHasBeenAnswered(true);

        expect(answer.hasBeenAnswered()).toBe(true);
    });

    it('validates the response against allowed responses and the callable', () => {
        expect(new Answer('yes').isValidResponse()).toBe(true);

        const rejected = new Answer('yes').withUserResponse('nope');
        expect(rejected.isValidResponse()).toBe(false);

        const viaCallable = new Answer('yes')
            .withValidationCallable((response) => response === 'nope')
            .withUserResponse('nope');
        expect(viaCallable.isValidResponse()).toBe(true);
    });

    it('does not duplicate the default response when it is already allowed', () => {
        const answer = new Answer('yes', null, false, 'You answered: `%s`', null, ['yes', 'no']);

        expect(answer.getAllowedResponses()).toStrictEqual(['yes', 'no']);
    });

    it('withDefaultResponse does not duplicate an already-allowed default', () => {
        const answer = new Answer('yes').withDefaultResponse('yes');

        expect(answer.getAllowedResponses()).toStrictEqual(['yes']);
    });

    it('accepts only the default response when given no allowed responses or validation callable', () => {
        // The allowed responses are never empty: the default response is always added to them, so
        // an Answer given neither an allowed-response list nor a validation callable accepts only
        // the default response.
        const answer = new Answer('yes');

        expect(answer.getAllowedResponses()).toStrictEqual(['yes']);
        expect(answer.hasValidationCallable()).toBe(false);
        expect(answer.isValidResponse()).toBe(true);
        expect(answer.withUserResponse('no').isValidResponse()).toBe(false);

        // Emptying the allowed responses is not possible; the default response is re-added.
        expect(answer.withAllowedResponses().getAllowedResponses()).toStrictEqual(['yes']);
    });

    it('instanceOf is true for an Answer and false otherwise', () => {
        expect(AnswerContract.instanceOf(new Answer('yes'))).toBe(true);
        expect(AnswerContract.instanceOf(null)).toBe(false);
        expect(AnswerContract.instanceOf({})).toBe(false);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                InteractionVectorFixture.projectAnswer(
                    InteractionVectorFixture.createAnswer(input as AnswerVectorContract),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.get-text'))(
        'get-text: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                InteractionVectorFixture.createAnswer(input as AnswerVectorContract).getText(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.is-valid-response'))(
        'is-valid-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                InteractionVectorFixture.createAnswer(input as AnswerVectorContract).isValidResponse(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.with-allowed-responses'))(
        'with-allowed-responses: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as AnswerVectorContract & { newAllowed: string[] };
                return InteractionVectorFixture.projectAnswer(
                    InteractionVectorFixture.createAnswer(vector).withAllowedResponses(...vector.newAllowed),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.with-default-response'))(
        'with-default-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as AnswerVectorContract & { newDefault: string };
                return InteractionVectorFixture.projectAnswer(
                    InteractionVectorFixture.createAnswer(vector).withDefaultResponse(vector.newDefault),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.message.answer.with-user-response'))(
        'with-user-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { defaultResponse, userResponse } = input as Required<AnswerVectorContract>;
                return InteractionVectorFixture.projectAnswer(
                    new Answer(defaultResponse).withUserResponse(userResponse),
                );
            });
        },
    );
});
