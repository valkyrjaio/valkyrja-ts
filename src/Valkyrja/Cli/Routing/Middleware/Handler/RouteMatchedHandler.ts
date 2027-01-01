/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { InputContract } from '../../../Interaction/Input/Contract/InputContract.ts';
import type { OutputContract } from '../../../Interaction/Output/Contract/OutputContract.ts';
import type { RouteContract } from '../../Data/Contract/RouteContract.ts';
import type { RouteMatchedMiddlewareContract } from '../Contract/RouteMatchedMiddlewareContract.ts';
import { Handler } from '../../../Middleware/Handler/Abstract/Handler.ts';
import type { RouteMatchedHandlerContract } from './Contract/RouteMatchedHandlerContract.ts';

export class RouteMatchedHandler extends Handler implements RouteMatchedHandlerContract {
    routeMatched(input: InputContract, route: RouteContract): RouteContract | OutputContract {
        const next = this.next;

        return next !== null
            ? this.getMiddleware<RouteMatchedMiddlewareContract>(next).routeMatched(input, route, this)
            : route;
    }
}
