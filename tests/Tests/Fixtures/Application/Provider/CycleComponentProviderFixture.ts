/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationComponentProvider } from '../../../../../src/Valkyrja/Application/Provider/ApplicationComponentProvider.ts';
import { CycleDependencyComponentProviderFixture } from './CycleDependencyComponentProviderFixture.ts';

import type { ComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

/** Test component provider that names itself through its dependency. */
export class CycleComponentProviderFixture extends ApplicationComponentProvider {
    override getComponentProviders(): ComponentProviderContract[] {
        return [new CycleDependencyComponentProviderFixture()];
    }
}
