/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Listener } from '../../../../../src/Valkyrja/Event/Data/Listener.ts';

import { EventFixture } from '../../../Fixtures/Event/EventFixture.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type {
    ListenerContract,
    ListenerHandler,
} from '../../../../../src/Valkyrja/Event/Data/Contract/ListenerContract.ts';

const handler: ListenerHandler = () => null;

/**
 * Make one call on the listener that a vector describes, and project the listener that the call returns.
 */
function runListenerVector(
    input: unknown,
    call: (listener: Listener, value: string) => ListenerContract,
    expectedHandler: ListenerHandler = handler,
): Record<string, unknown> {
    const vector = input as { eventId: string; name: string; with: string };
    const listener = new Listener(vector.eventId, vector.name, handler);
    const result = call(listener, vector.with);

    return {
        eventId: result.getEventId(),
        name: result.getName(),
        sameHandler: result.getHandler() === expectedHandler,
        originalUnchanged:
            listener.getEventId() === vector.eventId &&
            listener.getName() === vector.name &&
            listener.getHandler() === handler,
    };
}

describe('Listener', () => {
    it('withEventId returns a copy with the new event id', () => {
        const listener = new Listener(EventFixture.EVENT_ID, 'test', handler);

        expect(listener.getEventId()).toBe(EventFixture.EVENT_ID);

        const copy = listener.withEventId('another-event-id');

        expect(copy).not.toBe(listener);
        expect(copy.getEventId()).toBe('another-event-id');
        expect(listener.getEventId()).toBe(EventFixture.EVENT_ID);
    });

    it('withName returns a copy with the new name', () => {
        const listener = new Listener(EventFixture.EVENT_ID, 'test', handler);

        expect(listener.getName()).toBe('test');

        const copy = listener.withName('test2');

        expect(copy).not.toBe(listener);
        expect(copy.getName()).toBe('test2');
        expect(listener.getName()).toBe('test');
    });

    it('withHandler returns a copy with the new handler', () => {
        const listener = new Listener(EventFixture.EVENT_ID, 'test', handler);

        expect(listener.getHandler()).toBe(handler);

        const handler2: ListenerHandler = () => 'string';
        const copy = listener.withHandler(handler2);

        expect(copy).not.toBe(listener);
        expect(copy.getHandler()).toBe(handler2);
        expect(listener.getHandler()).toBe(handler);
    });

    it('a copy keeps every other property', () => {
        const listener = new Listener(EventFixture.EVENT_ID, 'test', handler);

        const copy = listener.withName('test2');

        expect(copy.getEventId()).toBe(EventFixture.EVENT_ID);
        expect(copy.getHandler()).toBe(handler);
    });

    it.for(VectorLoaderFixture.provide('event.data.listener.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runListenerVector(input, (listener) => listener),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.data.listener.with-event-id'))(
        'with-event-id: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runListenerVector(input, (listener, value) => listener.withEventId(value)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.data.listener.with-name'))(
        'with-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runListenerVector(input, (listener, value) => listener.withName(value)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.data.listener.with-handler'))(
        'with-handler: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const replacement: ListenerHandler = () => 'replacement';

                return runListenerVector(input, (listener) => listener.withHandler(replacement), replacement);
            });
        },
    );
});
