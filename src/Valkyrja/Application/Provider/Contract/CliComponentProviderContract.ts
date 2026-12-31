/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ComponentProviderContract } from './ComponentProviderContract.ts';

import type { CliRouteProviderContract } from '../../../Cli/Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { ApplicationContract } from '../../Kernel/Contract/ApplicationContract.ts';

export interface CliComponentProviderContract extends ComponentProviderContract {
    getCliProviders(app: ApplicationContract): CliRouteProviderContract[];
}

export namespace CliComponentProviderContract {
    export function instanceOf(value: unknown): value is CliComponentProviderContract {
        return ComponentProviderContract.instanceOf(value) && 'getCliProviders' in value;
    }
}
