/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';

import { Checkout } from '@valkyrjaio/ci-forseti/Checkout/Checkout.ts';
import { Manifest } from '@valkyrjaio/ci-forseti/Manifest/Manifest.ts';
import { TemporaryCopy } from '@valkyrjaio/ci-forseti/Support/TemporaryCopy.ts';
import { VectorLoader } from '@valkyrjaio/ci-forseti/Vector/VectorLoader.ts';
import { afterAll } from 'vitest';

import type { VectorCase } from '@valkyrjaio/ci-forseti/Vector/Data/VectorCase.ts';

/**
 * Reads the test vectors of the Forseti checkout as cases that a unit test provides.
 */
export class VectorLoaderFixture {
    static {
        afterAll(() => {
            TemporaryCopy.removeAll();
        });
    }

    /**
     * Get the cases of one operation from the environment's checkout, as data provider rows.
     */
    static provide(operation: string): VectorCase[] {
        return VectorLoaderFixture.create().getCases(operation);
    }

    /**
     * Create a loader of the environment's checkout.
     */
    static create(): VectorLoader {
        return new VectorLoader(Checkout.fromEnvironment(), VectorLoaderFixture.createManifest());
    }

    /**
     * Create the manifest at the root of this repository.
     */
    static createManifest(): Manifest {
        return new Manifest(fileURLToPath(new URL('../../../../parity.json', import.meta.url)));
    }
}
