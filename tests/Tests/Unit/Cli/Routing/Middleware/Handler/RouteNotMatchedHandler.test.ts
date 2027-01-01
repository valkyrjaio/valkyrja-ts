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
import { RouteNotMatchedHandler } from '../../../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteNotMatchedHandler.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { LabelMiddlewareFixture } from '../../../../../Fixtures/Cli/Vector/LabelMiddlewareFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('RouteNotMatchedHandler', () => {
    it('passes the output through when there is no middleware', () => {
        const output = new Output();

        expect(new RouteNotMatchedHandler(new Container()).routeNotMatched(new Input(), output)).toBe(output);
    });

    it('delegates to the next middleware', () => {
        const other = new Output();
        const container = new Container();
        container.setSingleton('mw', { routeNotMatched: vi.fn(() => other) });

        expect(new RouteNotMatchedHandler(container, 'mw').routeNotMatched(new Input(), new Output())).toBe(other);
    });

    it.for(VectorLoaderFixture.provide('cli.routing.middleware.handler.route-not-matched-handler.route-not-matched'))(
        'route-not-matched: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                LabelMiddlewareFixture.run(input, RouteNotMatchedHandler, (handler) => {
                    handler.routeNotMatched(new Input(), new Output());
                }),
            );
        },
    );
});
