/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';

import { Checkout } from '@valkyrjaio/ci-forseti/Checkout/Checkout.ts';
import { describe, it } from 'vitest';

import { VectorAssertFixture } from '../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../Fixtures/Vector/VectorLoaderFixture.ts';
import { VectorParityFixture } from '../../Fixtures/Vector/VectorParityFixture.ts';

describe('Parity', () => {
    const parity = new VectorParityFixture(Checkout.fromEnvironment(), VectorLoaderFixture.createManifest());
    const consumed = parity.getConsumedOperations(fileURLToPath(new URL('../../', import.meta.url)));

    it('the checkout is at the pinned revision', (context) => {
        VectorAssertFixture.assertOutcome(parity.pinnedRevision(), context);
    });

    it('the manifest declares only known components', (context) => {
        VectorAssertFixture.assertOutcome(parity.knownComponents(), context);
    });

    it('the manifest declares only known adapters', (context) => {
        VectorAssertFixture.assertOutcome(parity.knownAdapters(), context);
    });

    it.for(VectorLoaderFixture.create().getKnownComponents())(
        'every operation of %s has a consumer',
        (component, context) => {
            VectorAssertFixture.assertOutcome(parity.consumers(component, consumed), context);
        },
    );
});
