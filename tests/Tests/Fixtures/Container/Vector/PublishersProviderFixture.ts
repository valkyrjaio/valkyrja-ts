/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { ServiceProviderContract } from '../../../../../src/Valkyrja/Container/Provider/Contract/ServiceProviderContract.ts';

/**
 * A service provider with the publishers that a container vector states, including one that cannot be called.
 */
export class PublishersProviderFixture implements ServiceProviderContract {
    constructor(private readonly callbacks: Record<string, ((container: ContainerContract) => void) | null>) {}

    publishers(): Record<string, (container: ContainerContract) => void> {
        return this.callbacks as Record<string, (container: ContainerContract) => void>;
    }
}
