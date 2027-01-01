/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorEventFixture } from './VectorEventFixture.ts';

import type { DispatchCollectableEventContract } from '../../../../../src/Valkyrja/Event/Contract/DispatchCollectableEventContract.ts';

/**
 * An event of an event vector that collects each dispatch.
 */
export class CollectableVectorEventFixture extends VectorEventFixture implements DispatchCollectableEventContract {
    private readonly dispatches: unknown[] = [];

    addDispatch(dispatch: unknown): void {
        this.dispatches.push(dispatch);
    }

    getDispatches(): unknown[] {
        return this.dispatches;
    }
}
