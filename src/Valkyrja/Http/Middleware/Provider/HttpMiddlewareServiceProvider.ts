/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ServiceProviderContract } from '../../../Container/Provider/Contract/ServiceProviderContract.ts';
import { HttpMiddlewareServiceId } from '../Constant/HttpMiddlewareServiceId.ts';
import type { RequestReceivedHandlerContract } from '../Handler/Contract/RequestReceivedHandlerContract.ts';
import type { ResponseSentHandlerContract } from '../Handler/Contract/ResponseSentHandlerContract.ts';
import type { SendingResponseHandlerContract } from '../Handler/Contract/SendingResponseHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../Handler/Contract/ThrowableCaughtHandlerContract.ts';
import { RequestReceivedHandler } from '../Handler/RequestReceivedHandler.ts';
import { ResponseSentHandler } from '../Handler/ResponseSentHandler.ts';
import { SendingResponseHandler } from '../Handler/SendingResponseHandler.ts';
import { ThrowableCaughtHandler } from '../Handler/ThrowableCaughtHandler.ts';

export class HttpMiddlewareServiceProvider implements ServiceProviderContract {
    publishers(): Record<string, (container: ContainerContract) => void> {
        return {
            [HttpMiddlewareServiceId.RequestReceivedHandlerContract]:
                HttpMiddlewareServiceProvider.publishRequestReceivedHandler,
            [HttpMiddlewareServiceId.ThrowableCaughtHandlerContract]:
                HttpMiddlewareServiceProvider.publishThrowableCaughtHandler,
            [HttpMiddlewareServiceId.SendingResponseHandlerContract]:
                HttpMiddlewareServiceProvider.publishSendingResponseHandler,
            [HttpMiddlewareServiceId.ResponseSentHandlerContract]:
                HttpMiddlewareServiceProvider.publishResponseSentHandler,
        };
    }

    static publishRequestReceivedHandler(this: void, container: ContainerContract): void {
        container.setSingleton<RequestReceivedHandlerContract>(
            HttpMiddlewareServiceId.RequestReceivedHandlerContract,
            new RequestReceivedHandler(container),
        );
    }

    static publishThrowableCaughtHandler(this: void, container: ContainerContract): void {
        container.setSingleton<ThrowableCaughtHandlerContract>(
            HttpMiddlewareServiceId.ThrowableCaughtHandlerContract,
            new ThrowableCaughtHandler(container),
        );
    }

    static publishSendingResponseHandler(this: void, container: ContainerContract): void {
        container.setSingleton<SendingResponseHandlerContract>(
            HttpMiddlewareServiceId.SendingResponseHandlerContract,
            new SendingResponseHandler(container),
        );
    }

    static publishResponseSentHandler(this: void, container: ContainerContract): void {
        container.setSingleton<ResponseSentHandlerContract>(
            HttpMiddlewareServiceId.ResponseSentHandlerContract,
            new ResponseSentHandler(container),
        );
    }
}
