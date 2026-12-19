/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ComponentProviderContract } from './ComponentProviderContract.ts';

import type { HttpRouteProviderContract } from '../../../Http/Routing/Provider/Contract/HttpRouteProviderContract.ts';
import type { ApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';

export interface HttpComponentProviderContract extends ComponentProviderContract {
    getHttpProviders(app: ApplicationContract): HttpRouteProviderContract[];
}

export namespace HttpComponentProviderContract {
    export function instanceOf(value: unknown): value is HttpComponentProviderContract {
        return ComponentProviderContract.instanceOf(value) && 'getHttpProviders' in value;
    }
}
