/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationContract as ParentApplicationContract } from '../../../../Application/Kernel/Contract/ApplicationContract.ts';

import type { CliRouteProviderContract } from '../../../Routing/Provider/Contract/CliRouteProviderContract.ts';

export interface ApplicationContract extends ParentApplicationContract {
    getCliProviders(): CliRouteProviderContract[];
}

export namespace ApplicationContract {
    export function instanceOf(value: unknown): value is ApplicationContract {
        return ParentApplicationContract.instanceOf(value) && 'getCliProviders' in value;
    }
}
