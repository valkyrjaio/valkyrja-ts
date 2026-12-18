/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ChildApplication } from './Abstract/ChildApplication.ts';

import type { ContainerContract } from '../../Container/Manager/Contract/ContainerContract.ts';
import type { HttpRouteProviderContract } from '../../Http/Routing/Provider/Contract/HttpRouteProviderContract.ts';
import type { HttpApplicationContract } from './Contract/HttpApplicationContract.ts';

export class HttpChildApplication extends ChildApplication implements HttpApplicationContract {
    constructor(
        protected override readonly parent: HttpApplicationContract,
        container: ContainerContract,
    ) {
        super(parent, container);
    }

    getHttpProviders(): HttpRouteProviderContract[] {
        return this.parent.getHttpProviders();
    }
}
