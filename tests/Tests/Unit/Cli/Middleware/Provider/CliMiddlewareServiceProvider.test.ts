/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { Input } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Output } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Output.ts';
import { CliMiddlewareServiceId } from '../../../../../../src/Valkyrja/Cli/Middleware/Constant/CliMiddlewareServiceId.ts';
import { ProcessExitingHandler } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/ProcessExitingHandler.ts';
import { InputReceivedHandler } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/InputReceivedHandler.ts';
import { ThrowableCaughtHandler } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/ThrowableCaughtHandler.ts';
import { CliMiddlewareServiceProvider } from '../../../../../../src/Valkyrja/Cli/Middleware/Provider/CliMiddlewareServiceProvider.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import type { InputReceivedHandlerContract } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';
import type { ProcessExitingHandlerContract } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ProcessExitingHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';

function containerWithConfig(): Container {
    const container = new Container();
    container.setSingleton(CliApplicationServiceId.CliConfigContract, {
        inputReceivedMiddleware: [],
        throwableCaughtMiddleware: [],
        processExitingMiddleware: [],
    });

    return container;
}

describe('CliMiddlewareServiceProvider', () => {
    it('publishes all three middleware handler ids', () => {
        const publishers = new CliMiddlewareServiceProvider().publishers();

        expect(Object.keys(publishers)).toHaveLength(3);
    });

    it.each([
        [
            CliMiddlewareServiceProvider.publishInputReceivedHandler,
            CliMiddlewareServiceId.InputReceivedHandlerContract,
            InputReceivedHandler,
        ],
        [
            CliMiddlewareServiceProvider.publishThrowableCaughtHandler,
            CliMiddlewareServiceId.ThrowableCaughtHandlerContract,
            ThrowableCaughtHandler,
        ],
        [
            CliMiddlewareServiceProvider.publishProcessExitingHandler,
            CliMiddlewareServiceId.ProcessExitingHandlerContract,
            ProcessExitingHandler,
        ],
    ])('registers a handler singleton', (publish, id, HandlerClass) => {
        const container = containerWithConfig();

        publish(container);

        expect(container.getSingleton(id)).toBeInstanceOf(HandlerClass);
    });

    it('gives each handler its own middleware from the config', () => {
        const calls: string[] = [];
        const container = new Container();
        container.setSingleton(CliApplicationServiceId.CliConfigContract, {
            inputReceivedMiddleware: ['received'],
            throwableCaughtMiddleware: ['caught'],
            processExitingMiddleware: ['exiting'],
        });
        container.setSingleton('received', { inputReceived: () => calls.push('received') });
        container.setSingleton('caught', { throwableCaught: () => calls.push('caught') });
        container.setSingleton('exiting', { processExiting: () => calls.push('exiting') });

        CliMiddlewareServiceProvider.publishInputReceivedHandler(container);
        CliMiddlewareServiceProvider.publishThrowableCaughtHandler(container);
        CliMiddlewareServiceProvider.publishProcessExitingHandler(container);

        container
            .getSingleton<InputReceivedHandlerContract>(CliMiddlewareServiceId.InputReceivedHandlerContract)
            .inputReceived(new Input());
        container
            .getSingleton<ThrowableCaughtHandlerContract>(CliMiddlewareServiceId.ThrowableCaughtHandlerContract)
            .throwableCaught(new Input(), new Output(), new Error('x'));
        container
            .getSingleton<ProcessExitingHandlerContract>(CliMiddlewareServiceId.ProcessExitingHandlerContract)
            .processExiting(new Input(), new Output());

        expect(calls).toStrictEqual(['received', 'caught', 'exiting']);
    });
});
