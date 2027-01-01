/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ServerRequestContract } from '../../../Message/Request/Contract/ServerRequestContract.ts';
import { RequestStruct } from './RequestStruct.ts';

export abstract class ParsedBodyRequestStruct extends RequestStruct {
    protected getOnlyParamsFromRequest(request: ServerRequestContract, ...keys: string[]): Record<string, unknown> {
        const params = request.getParsedBody().getOnly(...keys);

        return Object.fromEntries(Object.entries(params).map(([name, values]) => [name, values[0]]));
    }

    protected getExceptParamsFromRequest(request: ServerRequestContract, ...keys: string[]): Record<string, unknown> {
        return request.getParsedBody().getAllExcept(...keys);
    }
}
