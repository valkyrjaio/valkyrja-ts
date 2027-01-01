/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { CollectableVectorEventFixture } from './CollectableVectorEventFixture.ts';

import type { StoppableEventContract } from '../../../../../src/Valkyrja/Event/Contract/StoppableEventContract.ts';

/**
 * An event of an event vector that collects each dispatch, and that is stopped or not from the start.
 */
export class StoppableVectorEventFixture extends CollectableVectorEventFixture implements StoppableEventContract {
    constructor(
        eventId: string,
        private readonly propagationStopped: boolean,
    ) {
        super(eventId);
    }

    isPropagationStopped(): boolean {
        return this.propagationStopped;
    }
}
