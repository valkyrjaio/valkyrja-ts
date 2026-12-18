/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { CliComponentProviderContract } from '../Provider/Contract/CliComponentProviderContract.ts';
import { Valkyrja } from './Abstract/Valkyrja.ts';

import type { CliRouteProviderContract } from '../../Cli/Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { CliApplicationContract } from './Contract/CliApplicationContract.ts';

export class CliValkyrja extends Valkyrja implements CliApplicationContract {
    protected cliRouteProviders: CliRouteProviderContract[] = [];

    getCliProviders(): CliRouteProviderContract[] {
        if (this.cliRouteProviders.length > 0) {
            return this.cliRouteProviders;
        }

        const providers: CliRouteProviderContract[][] = [];

        for (const provider of this.getProviders()) {
            if (CliComponentProviderContract.instanceOf(provider)) {
                providers.push(provider.getCliProviders(this));
            }
        }

        this.cliRouteProviders = [...new Set(providers.flat())];

        return this.cliRouteProviders;
    }
}
