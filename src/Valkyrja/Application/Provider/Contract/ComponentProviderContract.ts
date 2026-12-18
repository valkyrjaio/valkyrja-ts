/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ListenerProviderContract } from '../../../Event/Provider/Contract/ListenerProviderContract.ts';
import type { ServiceProviderContract } from '../../../Container/Provider/Contract/ServiceProviderContract.ts';
import type { ApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';

export interface ComponentProviderContract {
    getComponentProviders(app: ApplicationContract): ComponentProviderContract[];
    getContainerProviders(app: ApplicationContract): ServiceProviderContract[];
    getEventProviders(app: ApplicationContract): ListenerProviderContract[];
}

export namespace ComponentProviderContract {
    export function instanceOf(value: unknown): value is ComponentProviderContract {
        return typeof value === 'object' && value !== null && 'getComponentProviders' in value;
    }
}
