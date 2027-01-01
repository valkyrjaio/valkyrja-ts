/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { CliApplicationServiceId } from '../../Application/Constant/CliApplicationServiceId.ts';
import type { CliConfigContract } from '../../Application/Data/Contract/CliConfigContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ServiceProviderContract } from '../../../Container/Provider/Contract/ServiceProviderContract.ts';
import { CliMiddlewareServiceId } from '../Constant/CliMiddlewareServiceId.ts';
import type { ProcessExitingHandlerContract } from '../Handler/Contract/ProcessExitingHandlerContract.ts';
import type { InputReceivedHandlerContract } from '../Handler/Contract/InputReceivedHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../Handler/Contract/ThrowableCaughtHandlerContract.ts';
import { ProcessExitingHandler } from '../Handler/ProcessExitingHandler.ts';
import { InputReceivedHandler } from '../Handler/InputReceivedHandler.ts';
import { ThrowableCaughtHandler } from '../Handler/ThrowableCaughtHandler.ts';

export class CliMiddlewareServiceProvider implements ServiceProviderContract {
    publishers(): Record<string, (container: ContainerContract) => void> {
        return {
            [CliMiddlewareServiceId.InputReceivedHandlerContract]:
                CliMiddlewareServiceProvider.publishInputReceivedHandler,
            [CliMiddlewareServiceId.ThrowableCaughtHandlerContract]:
                CliMiddlewareServiceProvider.publishThrowableCaughtHandler,
            [CliMiddlewareServiceId.ProcessExitingHandlerContract]:
                CliMiddlewareServiceProvider.publishProcessExitingHandler,
        };
    }

    static publishInputReceivedHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new InputReceivedHandler(container);

        container.setSingleton<InputReceivedHandlerContract>(
            CliMiddlewareServiceId.InputReceivedHandlerContract,
            handler,
        );

        handler.add(...config.inputReceivedMiddleware);
    }

    static publishThrowableCaughtHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new ThrowableCaughtHandler(container);

        container.setSingleton<ThrowableCaughtHandlerContract>(
            CliMiddlewareServiceId.ThrowableCaughtHandlerContract,
            handler,
        );

        handler.add(...config.throwableCaughtMiddleware);
    }

    static publishProcessExitingHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new ProcessExitingHandler(container);

        container.setSingleton<ProcessExitingHandlerContract>(
            CliMiddlewareServiceId.ProcessExitingHandlerContract,
            handler,
        );

        handler.add(...config.processExitingMiddleware);
    }
}
