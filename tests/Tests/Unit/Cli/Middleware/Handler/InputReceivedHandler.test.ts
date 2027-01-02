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
import { InputReceivedHandler } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/InputReceivedHandler.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { LabelMiddlewareFixture } from '../../../../Fixtures/Cli/Vector/LabelMiddlewareFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { InputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { InputReceivedHandlerContract } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';

describe('InputReceivedHandler', () => {
    it('passes the input through when there is no middleware', () => {
        const input = new Input();

        expect(new InputReceivedHandler(new Container()).inputReceived(input)).toBe(input);
    });

    it('delegates to the next middleware resolved from the container', () => {
        const output = new Output();
        const container = new Container();
        const middleware = { inputReceived: vi.fn(() => output) };
        container.setSingleton('mw', middleware);

        expect(new InputReceivedHandler(container, 'mw').inputReceived(new Input())).toBe(output);
        expect(middleware.inputReceived).toHaveBeenCalledTimes(1);
    });

    it('appends middleware to the chain via add', () => {
        const output = new Output();
        const container = new Container();
        container.setSingleton('mw', { inputReceived: vi.fn(() => output) });

        const handler = new InputReceivedHandler(container);
        handler.add('mw');

        expect(handler.inputReceived(new Input())).toBe(output);
    });

    it('runs every middleware in the order given, and a repeated one each time', () => {
        const input = new Input();
        const calls: string[] = [];
        const container = new Container();
        for (const id of ['first', 'second']) {
            container.setSingleton(id, {
                inputReceived: (received: InputContract, handler: InputReceivedHandlerContract) => {
                    calls.push(id);

                    return handler.inputReceived(received);
                },
            });
        }

        const handler = new InputReceivedHandler(container, 'first', 'second');
        handler.add('first');

        expect(handler.inputReceived(input)).toBe(input);
        expect(calls).toStrictEqual(['first', 'second', 'first']);
    });

    it.for(VectorLoaderFixture.provide('cli.middleware.handler.input-received-handler.input-received'))(
        'input-received: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                LabelMiddlewareFixture.run(input, InputReceivedHandler, (handler) => {
                    handler.inputReceived(new Input());
                }),
            );
        },
    );
});
