/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationComponentProvider } from '../../../../../src/Valkyrja/Application/Provider/ApplicationComponentProvider.ts';
import { CycleComponentProviderFixture } from './CycleComponentProviderFixture.ts';

import type { ComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

/** Test component provider that names the provider that depends on it. */
export class CycleDependencyComponentProviderFixture extends ApplicationComponentProvider {
    override getComponentProviders(): ComponentProviderContract[] {
        return [new CycleComponentProviderFixture()];
    }
}
