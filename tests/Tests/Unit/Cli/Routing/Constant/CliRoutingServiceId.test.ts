/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliRoutingServiceId } from '../../../../../../src/Valkyrja/Cli/Routing/Constant/CliRoutingServiceId.ts';

describe('CliRoutingServiceId', () => {
    it('exposes the service ids of the route stage handlers', () => {
        expect(CliRoutingServiceId.RouteMatchedHandlerContract).toBe(
            'Valkyrja.Cli.Routing.Middleware.Handler.RouteMatchedHandlerContract',
        );
        expect(CliRoutingServiceId.RouteNotMatchedHandlerContract).toBe(
            'Valkyrja.Cli.Routing.Middleware.Handler.RouteNotMatchedHandlerContract',
        );
        expect(CliRoutingServiceId.RouteDispatchedHandlerContract).toBe(
            'Valkyrja.Cli.Routing.Middleware.Handler.RouteDispatchedHandlerContract',
        );
    });
});
