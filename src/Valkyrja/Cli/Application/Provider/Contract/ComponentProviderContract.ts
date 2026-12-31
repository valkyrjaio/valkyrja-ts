/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ComponentProviderContract as ParentComponentProviderContract } from '../../../../Application/Provider/Contract/ComponentProviderContract.ts';

import type { CliRouteProviderContract } from '../../../Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { ApplicationContract } from '../../../../Application/Kernel/Contract/ApplicationContract.ts';

export interface ComponentProviderContract extends ParentComponentProviderContract {
    getCliProviders(app: ApplicationContract): CliRouteProviderContract[];
}

export namespace ComponentProviderContract {
    export function instanceOf(value: unknown): value is ComponentProviderContract {
        return ParentComponentProviderContract.instanceOf(value) && 'getCliProviders' in value;
    }
}
