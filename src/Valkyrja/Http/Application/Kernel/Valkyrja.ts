/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Valkyrja as AbstractValkyrja } from '../../../Application/Kernel/Abstract/Valkyrja.ts';
import { ComponentProviderContract } from '../Provider/Contract/ComponentProviderContract.ts';

import type { HttpRouteProviderContract } from '../../Routing/Provider/Contract/HttpRouteProviderContract.ts';
import type { ApplicationContract } from './Contract/ApplicationContract.ts';

export class Valkyrja extends AbstractValkyrja implements ApplicationContract {
    override getHttpProviders(): HttpRouteProviderContract[] {
        if (this.httpRouteProviders.length > 0) {
            return this.httpRouteProviders;
        }

        const providers: HttpRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            if (ComponentProviderContract.instanceOf(provider)) {
                providers.push(provider.getHttpProviders(this));
            }
        }

        this.httpRouteProviders = providers.flat();

        return this.httpRouteProviders;
    }
}
