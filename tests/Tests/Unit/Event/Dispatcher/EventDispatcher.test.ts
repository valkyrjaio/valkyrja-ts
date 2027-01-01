/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { assert, describe, expect, it } from 'vitest';

import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ListenerCollection } from '../../../../../src/Valkyrja/Event/Collection/ListenerCollection.ts';
import { Listener } from '../../../../../src/Valkyrja/Event/Data/Listener.ts';
import { EventDispatcher } from '../../../../../src/Valkyrja/Event/Dispatcher/EventDispatcher.ts';
import { EventInvalidEventException } from '../../../../../src/Valkyrja/Event/Throwable/Exception/EventInvalidEventException.ts';

import { ArgumentsCapableEventFixture } from '../../../Fixtures/Event/ArgumentsCapableEventFixture.ts';
import { DispatchCollectableEventFixture } from '../../../Fixtures/Event/DispatchCollectableEventFixture.ts';
import { EventFixture } from '../../../Fixtures/Event/EventFixture.ts';
import { StoppableEventFixture } from '../../../Fixtures/Event/StoppableEventFixture.ts';
import { EventVectorFixture } from '../../../Fixtures/Event/Vector/EventVectorFixture.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { EventContract } from '../../../../../src/Valkyrja/Event/Contract/EventContract.ts';
import type { ListenerContract } from '../../../../../src/Valkyrja/Event/Data/Contract/ListenerContract.ts';
import type { EventVectorListenerContract } from '../../../Fixtures/Event/Vector/Contract/EventVectorListenerContract.ts';

const collectableEventId = DispatchCollectableEventFixture.EVENT_ID;

const makeListener = (name: string, eventId: string, returns: unknown = 'test'): ListenerContract =>
    new Listener(eventId, name, () => returns);

const makeContainer = (): ContainerContract => {
    const container = new Container();

    container.bind(collectableEventId, () => new DispatchCollectableEventFixture());
    container.bind(StoppableEventFixture.EVENT_ID, () => new StoppableEventFixture());
    container.bind(ArgumentsCapableEventFixture.EVENT_ID, () => new ArgumentsCapableEventFixture());
    container.bind(EventFixture.EVENT_ID, () => new EventFixture());

    return container;
};

interface DispatchVectorInput {
    event: string;
    eventId: string;
    listeners: EventVectorListenerContract[];
    given?: EventVectorListenerContract[];
    bindings?: Record<string, string>;
}

/**
 * Create a collection that holds the listeners that a vector describes, in order.
 */
function vectorCollection(listeners: EventVectorListenerContract[]): ListenerCollection {
    const collection = new ListenerCollection();

    for (const listener of listeners) {
        collection.addListener(EventVectorFixture.createListener(listener));
    }

    return collection;
}

/**
 * Dispatch the event that a vector names, and project the event that the call returns.
 */
function runDispatchVector(
    input: unknown,
    dispatch: (dispatcher: EventDispatcher, event: EventContract, given: ListenerContract[]) => EventContract,
): Record<string, unknown> {
    const vector = input as DispatchVectorInput;
    const event = EventVectorFixture.createEvent(vector.event);
    const given = (vector.given ?? []).map((listener) => EventVectorFixture.createListener(listener));
    const result = dispatch(new EventDispatcher(vectorCollection(vector.listeners), new Container()), event, given);

    return { sameEvent: result === event, dispatches: EventVectorFixture.projectDispatches(result) };
}

/**
 * Dispatch the event that a vector names to its one given listener, and project what the handler received too.
 */
function runDispatchListenerVector(input: unknown): Record<string, unknown> {
    const received: unknown[][] = [];
    const container = new Container();

    return {
        ...runDispatchVector(input, (_dispatcher, event) => {
            const [listener] = (input as DispatchVectorInput).given ?? [];

            assert.isDefined(listener);

            return new EventDispatcher(new ListenerCollection(), container).dispatchListener(
                event,
                EventVectorFixture.createListener(listener, (handlerContainer, args) => {
                    received.push([handlerContainer === container, args['event'] === event]);

                    return listener.returns;
                }),
            );
        }),
        receivedContainer: received.length === 1 && received[0]?.[0] === true,
        receivedEvent: received.length === 1 && received[0]?.[1] === true,
    };
}

/**
 * Dispatch the event id that a vector names, and project the event that the call returns.
 */
function runDispatchByIdVector(
    input: unknown,
    dispatch: (dispatcher: EventDispatcher, eventId: string) => EventContract,
): Record<string, unknown> {
    const { eventId, listeners, bindings } = input as DispatchVectorInput;
    const container = new Container();
    const resolved: object[] = [];

    // With no bindings, the container resolves the event id to a new event of that id.
    for (const [id, target] of Object.entries(bindings ?? { [eventId]: eventId })) {
        container.bind(id, () => {
            const object = EventVectorFixture.create(target);

            resolved.push(object);

            return object;
        });
    }

    const result = dispatch(new EventDispatcher(vectorCollection(listeners), container), eventId);

    return {
        eventId: result.getEventId(),
        returnsTheResolvedEvent: resolved.length === 1 && result === resolved[0],
        dispatches: EventVectorFixture.projectDispatches(result),
    };
}

describe('EventDispatcher', () => {
    it('builds with its own collection and container when it is given neither', () => {
        const dispatcher = new EventDispatcher();

        const event = new EventFixture();

        expect(dispatcher.dispatch(event)).toBe(event);
    });

    it('dispatch runs every listener for the event', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('listener', collectableEventId));

        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new DispatchCollectableEventFixture();

        expect(dispatcher.dispatch(event)).toBe(event);
        expect(event.getDispatches()).toStrictEqual(['test']);
    });

    it('dispatch collects each dispatch in the order that the listeners were added', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('first', collectableEventId, 'one'));
        collection.addListener(makeListener('second', collectableEventId, 'two'));
        collection.addListener(makeListener('third', collectableEventId, 'three'));

        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new DispatchCollectableEventFixture();

        dispatcher.dispatch(event);

        expect(event.getDispatches()).toStrictEqual(['one', 'two', 'three']);
    });

    it('dispatch passes the container and the event to the handler', () => {
        const collection = new ListenerCollection();
        const container = makeContainer();
        const event = new DispatchCollectableEventFixture();

        let receivedContainer: ContainerContract | undefined = undefined;
        let receivedEvent: unknown = undefined;

        collection.addListener(
            new Listener(collectableEventId, 'listener', (handlerContainer, args) => {
                receivedContainer = handlerContainer;
                receivedEvent = args['event'];

                return null;
            }),
        );

        new EventDispatcher(collection, container).dispatch(event);

        expect(receivedContainer).toBe(container);
        expect(receivedEvent).toBe(event);
    });

    it('dispatch leaves an event that collects nothing alone', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('listener', EventFixture.EVENT_ID));

        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new EventFixture();

        expect(dispatcher.dispatch(event)).toBe(event);
    });

    it('dispatchIfHasListeners runs the listeners only when the event has some', () => {
        const collection = new ListenerCollection();
        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new DispatchCollectableEventFixture();

        expect(dispatcher.dispatchIfHasListeners(event)).toBe(event);
        expect(event.getDispatches()).toStrictEqual([]);

        collection.addListener(makeListener('listener', collectableEventId));

        expect(dispatcher.dispatchIfHasListeners(event)).toBe(event);
        expect(event.getDispatches()).toStrictEqual(['test']);
    });

    it('dispatchById builds the event from the container and dispatches it', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('listener', collectableEventId));

        const dispatcher = new EventDispatcher(collection, makeContainer());

        const event = dispatcher.dispatchById(collectableEventId);

        assert.instanceOf(event, DispatchCollectableEventFixture);
        expect(event.getDispatches()).toStrictEqual(['test']);
    });

    it('dispatchById fills an arguments capable event with the arguments', () => {
        const dispatcher = new EventDispatcher(new ListenerCollection(), makeContainer());

        const event = dispatcher.dispatchById(ArgumentsCapableEventFixture.EVENT_ID, ['first', 'second']);

        assert.instanceOf(event, ArgumentsCapableEventFixture);
        expect(event.getArguments()).toStrictEqual(['first', 'second']);
    });

    it('dispatchById leaves an event that takes no arguments alone', () => {
        const dispatcher = new EventDispatcher(new ListenerCollection(), makeContainer());

        expect(dispatcher.dispatchById(EventFixture.EVENT_ID, ['ignored'])).toBeInstanceOf(EventFixture);
    });

    it('dispatchById throws when the container resolves something that is not an event', () => {
        const container = new Container();

        container.bind('Not.An.Event', () => ({}));

        const dispatcher = new EventDispatcher(new ListenerCollection(), container);

        expect(() => dispatcher.dispatchById('Not.An.Event')).toThrow(EventInvalidEventException);
    });

    it.each([
        ['dispatchById', (d: EventDispatcher, id: string): unknown => d.dispatchById(id)],
        ['dispatchByIdIfHasListeners', (d: EventDispatcher, id: string): unknown => d.dispatchByIdIfHasListeners(id)],
    ])('%s throws when the container resolves an event with another id', (_operation, dispatch) => {
        const container = new Container();

        container.bind('Another.Event', () => new EventFixture());

        expect(() => dispatch(new EventDispatcher(new ListenerCollection(), container), 'Another.Event')).toThrow(
            new EventInvalidEventException('Another.Event'),
        );
    });

    it('dispatchByIdIfHasListeners runs the listeners only when the event id has some', () => {
        const collection = new ListenerCollection();
        const dispatcher = new EventDispatcher(collection, makeContainer());

        const withoutListeners = dispatcher.dispatchByIdIfHasListeners(collectableEventId);

        assert.instanceOf(withoutListeners, DispatchCollectableEventFixture);
        expect(withoutListeners.getDispatches()).toStrictEqual([]);

        collection.addListener(makeListener('listener', collectableEventId));

        const withListeners = dispatcher.dispatchByIdIfHasListeners(collectableEventId);

        assert.instanceOf(withListeners, DispatchCollectableEventFixture);
        expect(withListeners.getDispatches()).toStrictEqual(['test']);
    });

    it.each([
        ['dispatchById', (d: EventDispatcher, id: string): unknown => d.dispatchById(id)],
        ['dispatchByIdIfHasListeners', (d: EventDispatcher, id: string): unknown => d.dispatchByIdIfHasListeners(id)],
    ])('%s gives the event no arguments when the caller passes none', (_operation, dispatch) => {
        const received: unknown[] = [];
        const container = new Container();
        container.bind(ArgumentsCapableEventFixture.EVENT_ID, (_container, args) => {
            received.push(args);

            return new ArgumentsCapableEventFixture();
        });

        const event = dispatch(
            new EventDispatcher(new ListenerCollection(), container),
            ArgumentsCapableEventFixture.EVENT_ID,
        );

        assert.instanceOf(event, ArgumentsCapableEventFixture);
        expect(event.getArguments()).toStrictEqual([]);
        expect(received).toStrictEqual([[]]);
    });

    it('dispatchByIdIfHasListeners fills an arguments capable event when it has no listeners', () => {
        const dispatcher = new EventDispatcher(new ListenerCollection(), makeContainer());

        const event = dispatcher.dispatchByIdIfHasListeners(ArgumentsCapableEventFixture.EVENT_ID, ['first']);

        assert.instanceOf(event, ArgumentsCapableEventFixture);
        expect(event.getArguments()).toStrictEqual(['first']);
    });

    it('a stoppable event stops the dispatcher before the next listener', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('first', StoppableEventFixture.EVENT_ID, 'one'));
        collection.addListener(makeListener('second', StoppableEventFixture.EVENT_ID, 'two'));
        collection.addListener(makeListener('third', StoppableEventFixture.EVENT_ID, 'three'));

        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new StoppableEventFixture();

        expect(dispatcher.dispatch(event)).toBe(event);
        expect(event.getDispatches()).toStrictEqual(['one']);
    });

    it('a stoppable event that does not stop propagation runs every listener', () => {
        const collection = new ListenerCollection();

        collection.addListener(makeListener('first', StoppableEventFixture.EVENT_ID, 'one'));
        collection.addListener(makeListener('second', StoppableEventFixture.EVENT_ID, 'two'));
        collection.addListener(makeListener('third', StoppableEventFixture.EVENT_ID, 'three'));

        const dispatcher = new EventDispatcher(collection, makeContainer());
        const event = new StoppableEventFixture(false);

        dispatcher.dispatch(event);

        expect(event.getDispatches()).toStrictEqual(['one', 'two', 'three']);
    });

    it('dispatchListeners runs the listeners that it is given', () => {
        const dispatcher = new EventDispatcher(new ListenerCollection(), makeContainer());
        const event = new DispatchCollectableEventFixture();

        dispatcher.dispatchListeners(
            event,
            makeListener('first', collectableEventId, 'one'),
            makeListener('second', collectableEventId, 'two'),
        );

        expect(event.getDispatches()).toStrictEqual(['one', 'two']);
    });

    it('dispatchListener runs one listener', () => {
        const dispatcher = new EventDispatcher(new ListenerCollection(), makeContainer());
        const event = new DispatchCollectableEventFixture();

        expect(dispatcher.dispatchListener(event, makeListener('listener', collectableEventId))).toBe(event);
        expect(event.getDispatches()).toStrictEqual(['test']);
    });

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch'))(
        'dispatch: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runDispatchVector(input, (dispatcher, event) => dispatcher.dispatch(event)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch-if-has-listeners'))(
        'dispatch-if-has-listeners: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runDispatchVector(input, (dispatcher, event) => dispatcher.dispatchIfHasListeners(event)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch-listeners'))(
        'dispatch-listeners: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runDispatchVector(input, (dispatcher, event, given) => dispatcher.dispatchListeners(event, ...given)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch-listener'))(
        'dispatch-listener: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runDispatchListenerVector);
        },
    );

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch-by-id'))(
        'dispatch-by-id: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runDispatchByIdVector(input, (dispatcher, eventId) => dispatcher.dispatchById(eventId)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('event.dispatcher.event-dispatcher.dispatch-by-id-if-has-listeners'))(
        'dispatch-by-id-if-has-listeners: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runDispatchByIdVector(input, (dispatcher, eventId) => dispatcher.dispatchByIdIfHasListeners(eventId)),
            );
        },
    );
});
