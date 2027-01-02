/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Input } from '../../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Output } from '../../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { RouteMatchedHandler } from '../../../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { Route } from '../../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { LabelMiddlewareFixture } from '../../../../../Fixtures/Cli/Vector/LabelMiddlewareFixture.ts';
import { RouteVectorFixture } from '../../../../../Fixtures/Cli/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputContract } from '../../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

const route = new Route('build', 'desc', (): OutputContract => new Output());

describe('RouteMatchedHandler', () => {
    it('passes the route through when there is no middleware', () => {
        expect(new RouteMatchedHandler(new Container()).routeMatched(new Input(), route)).toBe(route);
    });

    it('delegates to the next middleware', () => {
        const output = new Output();
        const container = new Container();
        container.setSingleton('mw', { routeMatched: vi.fn(() => output) });

        expect(new RouteMatchedHandler(container, 'mw').routeMatched(new Input(), route)).toBe(output);
    });

    it.for(VectorLoaderFixture.provide('cli.routing.middleware.handler.route-matched-handler.route-matched'))(
        'route-matched: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                LabelMiddlewareFixture.run(input, RouteMatchedHandler, (handler) => {
                    handler.routeMatched(new Input(), RouteVectorFixture.createRoute('route'));
                }),
            );
        },
    );
});
