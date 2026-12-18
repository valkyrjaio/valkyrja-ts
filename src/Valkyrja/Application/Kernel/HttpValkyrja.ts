/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { HttpComponentProviderContract } from '../Provider/Contract/HttpComponentProviderContract.ts';
import { Valkyrja } from './Abstract/Valkyrja.ts';

import type { HttpRouteProviderContract } from '../../Http/Routing/Provider/Contract/HttpRouteProviderContract.ts';
import type { HttpApplicationContract } from './Contract/HttpApplicationContract.ts';

export class HttpValkyrja extends Valkyrja implements HttpApplicationContract {
    protected httpRouteProviders: HttpRouteProviderContract[] = [];

    getHttpProviders(): HttpRouteProviderContract[] {
        if (this.httpRouteProviders.length > 0) {
            return this.httpRouteProviders;
        }

        const providers: HttpRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            if (HttpComponentProviderContract.instanceOf(provider)) {
                providers.push(provider.getHttpProviders(this));
            }
        }

        this.httpRouteProviders = [...new Set(providers.flat())];

        return this.httpRouteProviders;
    }
}
