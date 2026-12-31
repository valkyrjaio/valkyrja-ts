/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ComponentProviderContract as ParentComponentProviderContract } from '../../../../Application/Provider/Contract/ComponentProviderContract.ts';

import type { HttpRouteProviderContract } from '../../../Routing/Provider/Contract/HttpRouteProviderContract.ts';
import type { ApplicationContract } from '../../../../Application/Kernel/Contract/ApplicationContract.ts';

export interface ComponentProviderContract extends ParentComponentProviderContract {
    getHttpProviders(app: ApplicationContract): HttpRouteProviderContract[];
}

export namespace ComponentProviderContract {
    export function instanceOf(value: unknown): value is ComponentProviderContract {
        return ParentComponentProviderContract.instanceOf(value) && 'getHttpProviders' in value;
    }
}
