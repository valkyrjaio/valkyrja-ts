/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationContract } from './ApplicationContract.ts';

import type { HttpRouteProviderContract } from '../../../Http/Routing/Provider/Contract/HttpRouteProviderContract.ts';

export interface HttpApplicationContract extends ApplicationContract {
    getHttpProviders(): HttpRouteProviderContract[];
}

export namespace HttpApplicationContract {
    export function instanceOf(value: unknown): value is HttpApplicationContract {
        return ApplicationContract.instanceOf(value) && 'getHttpProviders' in value;
    }
}
