/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { EventContract } from '../../../../../src/Valkyrja/Event/Contract/EventContract.ts';
import { DispatchCollectableEventContract } from '../../../../../src/Valkyrja/Event/Contract/DispatchCollectableEventContract.ts';
import { Listener } from '../../../../../src/Valkyrja/Event/Data/Listener.ts';

import { VectorConsumerExceptionFixture } from '../../Vector/VectorConsumerExceptionFixture.ts';
import { CollectableVectorEventFixture } from './CollectableVectorEventFixture.ts';
import { StoppableVectorEventFixture } from './StoppableVectorEventFixture.ts';
import { VectorEventFixture } from './VectorEventFixture.ts';

import type {
    ListenerContract,
    ListenerHandler,
} from '../../../../../src/Valkyrja/Event/Data/Contract/ListenerContract.ts';
import type { EventVectorListenerContract } from './Contract/EventVectorListenerContract.ts';

/**
 * Builds the events and the listeners that the event vectors name, and projects them to neutral data.
 */
export class EventVectorFixture {
    /**
     * Create a new object for a neutral id, which is an event for every id except `not-an-event`.
     */
    static create(id: string): object {
        switch (id) {
            case 'plain-event':
            case 'other-event':
            case 'unknown-event':
                return new VectorEventFixture(id);
            case 'collectable-event':
                return new CollectableVectorEventFixture(id);
            case 'stoppable-event':
                return new StoppableVectorEventFixture(id, true);
            case 'unstopped-event':
                return new StoppableVectorEventFixture(id, false);
            case 'not-an-event':
                return {};
            default:
                throw new VectorConsumerExceptionFixture(`No event has the id \`${id}\``);
        }
    }

    /**
     * Create a new event for a neutral id.
     */
    static createEvent(id: string): EventContract {
        const event = EventVectorFixture.create(id);

        if (!EventContract.instanceOf(event)) {
            throw new VectorConsumerExceptionFixture(`The id \`${id}\` names no event`);
        }

        return event;
    }

    /**
     * Create the listener that a vector describes.
     */
    static createListener(
        listener: EventVectorListenerContract,
        handler: ListenerHandler = (): unknown => listener.returns,
    ): ListenerContract {
        return new Listener(listener.event, listener.name, handler);
    }

    /**
     * Project listeners to the name and the event id of each one, in order.
     */
    static projectListeners(listeners: ListenerContract[]): { name: string; eventId: string }[] {
        return listeners.map((listener) => ({ name: listener.getName(), eventId: listener.getEventId() }));
    }

    /**
     * Project what an event collected, or null for an event that collects nothing.
     */
    static projectDispatches(event: EventContract): unknown[] | null {
        return DispatchCollectableEventContract.instanceOf(event)
            ? event.getDispatches().map((dispatch) => dispatch ?? null)
            : null;
    }
}
