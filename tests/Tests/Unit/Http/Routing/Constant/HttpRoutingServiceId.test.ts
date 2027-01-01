/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpRoutingServiceId } from '../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';

describe('HttpRoutingServiceId', () => {
    it('exposes the service ids of the route stage handlers', () => {
        expect(HttpRoutingServiceId.RouteMatchedHandlerContract).toBe(
            'Valkyrja.Http.Routing.Middleware.Handler.RouteMatchedHandlerContract',
        );
        expect(HttpRoutingServiceId.RouteNotMatchedHandlerContract).toBe(
            'Valkyrja.Http.Routing.Middleware.Handler.RouteNotMatchedHandlerContract',
        );
        expect(HttpRoutingServiceId.RouteDispatchedHandlerContract).toBe(
            'Valkyrja.Http.Routing.Middleware.Handler.RouteDispatchedHandlerContract',
        );
    });
});
