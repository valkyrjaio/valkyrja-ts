/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Valkyrja as AbstractValkyrja } from '../../../Application/Kernel/Abstract/Valkyrja.ts';
import { ComponentProviderContract } from '../Provider/Contract/ComponentProviderContract.ts';

import type { CliRouteProviderContract } from '../../Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { ApplicationContract } from './Contract/ApplicationContract.ts';

export class Valkyrja extends AbstractValkyrja implements ApplicationContract {
    override getCliProviders(): CliRouteProviderContract[] {
        if (this.cliRouteProviders.length > 0) {
            return this.cliRouteProviders;
        }

        const providers: CliRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            if (ComponentProviderContract.instanceOf(provider)) {
                providers.push(provider.getCliProviders(this));
            }
        }

        this.cliRouteProviders = providers.flat();

        return this.cliRouteProviders;
    }
}
