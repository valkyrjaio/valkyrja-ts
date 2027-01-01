/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { HttpConfigContract } from '../../../../../Http/Application/Data/Contract/HttpConfigContract.ts';

export interface CliHttpConfigContract {
    readonly httpConfig: HttpConfigContract;
}

export namespace CliHttpConfigContract {
    export function instanceOf(value: unknown): value is CliHttpConfigContract {
        return (
            typeof value === 'object' &&
            value !== null &&
            'httpConfig' in value &&
            HttpConfigContract.instanceOf(value.httpConfig)
        );
    }
}
