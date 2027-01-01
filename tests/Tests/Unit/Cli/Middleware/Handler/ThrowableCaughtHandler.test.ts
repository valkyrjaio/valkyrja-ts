/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Input } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Output } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { ThrowableCaughtHandler } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/ThrowableCaughtHandler.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { LabelMiddlewareFixture } from '../../../../Fixtures/Cli/Vector/LabelMiddlewareFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ThrowableCaughtHandler', () => {
    it('passes the output through when there is no middleware', () => {
        const output = new Output();

        expect(new ThrowableCaughtHandler(new Container()).throwableCaught(new Input(), output, new Error('x'))).toBe(
            output,
        );
    });

    it('delegates to the next middleware', () => {
        const other = new Output();
        const container = new Container();
        container.setSingleton('mw', { throwableCaught: vi.fn(() => other) });

        expect(
            new ThrowableCaughtHandler(container, 'mw').throwableCaught(new Input(), new Output(), new Error('x')),
        ).toBe(other);
    });

    it.for(VectorLoaderFixture.provide('cli.middleware.handler.throwable-caught-handler.throwable-caught'))(
        'throwable-caught: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                LabelMiddlewareFixture.run(input, ThrowableCaughtHandler, (handler) => {
                    handler.throwableCaught(new Input(), new Output(), new Error('The throwable'));
                }),
            );
        },
    );
});
