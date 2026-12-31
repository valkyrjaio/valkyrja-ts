/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationContract } from './ApplicationContract.ts';

import type { CliRouteProviderContract } from '../../../Cli/Routing/Provider/Contract/CliRouteProviderContract.ts';

export interface CliApplicationContract extends ApplicationContract {
    getCliProviders(): CliRouteProviderContract[];
}

export namespace CliApplicationContract {
    export function instanceOf(value: unknown): value is CliApplicationContract {
        return ApplicationContract.instanceOf(value) && 'getCliProviders' in value;
    }
}
