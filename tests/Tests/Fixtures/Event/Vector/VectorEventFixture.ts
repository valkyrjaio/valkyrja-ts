/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { EventContract } from '../../../../../src/Valkyrja/Event/Contract/EventContract.ts';

/**
 * A plain event whose id is the neutral id that an event vector gives it.
 */
export class VectorEventFixture implements EventContract {
    constructor(private readonly eventId: string) {}

    getEventId(): string {
        return this.eventId;
    }
}
