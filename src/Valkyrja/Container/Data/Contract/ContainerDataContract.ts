/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ContainerContract } from '../../Manager/Contract/ContainerContract.ts';

export interface ContainerDataContract {
    /**
     * Get the id that each alias points to, keyed by the alias.
     */
    getAliases(): Record<string, string>;

    /**
     * Get each deferred publish callback, keyed by the service id that it publishes.
     */
    getCallbacks(): Record<string, (container: ContainerContract) => void>;

    /**
     * Get each service factory, keyed by the service id.
     */
    getServices(): Record<string, (container: ContainerContract, args?: unknown[]) => object>;

    /**
     * Get the id of each singleton, keyed by that id.
     */
    getSingletons(): Record<string, string>;
}

export namespace ContainerDataContract {
    export function instanceOf(value: unknown): value is ContainerDataContract {
        return typeof value === 'object' && value !== null && 'getAliases' in value;
    }
}
