/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorParity } from '@valkyrjaio/ci-forseti/Vector/VectorParity.ts';

/**
 * Finds the operations that the tests pass to `VectorLoaderFixture.provide()`.
 */
export class VectorParityFixture extends VectorParity {
    protected static override readonly CONSUMER_METHODS: readonly string[] = ['provide'];
}
