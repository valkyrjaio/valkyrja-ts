/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

import type { InputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { OutputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { InputReceivedMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/InputReceivedMiddlewareContract.ts';
import type { ProcessExitingMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/ProcessExitingMiddlewareContract.ts';
import type { ThrowableCaughtMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/ThrowableCaughtMiddlewareContract.ts';
import type { HandlerContract } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/HandlerContract.ts';
import type { InputReceivedHandlerContract } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/InputReceivedHandlerContract.ts';
import type { ProcessExitingHandlerContract } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ProcessExitingHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouteContract } from '../../../../../src/Valkyrja/Cli/Routing/Data/Contract/RouteContract.ts';
import type { RouteDispatchedMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Contract/RouteDispatchedMiddlewareContract.ts';
import type { RouteMatchedMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts';
import type { RouteNotMatchedMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts';
import type { RouteDispatchedHandlerContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts';
import type { RouteMatchedHandlerContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts';
import type { RouteNotMatchedHandlerContract } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';

/**
 * The middleware of a Cli vector, which records its label at every stage, and ends the chain for the label `stop`.
 */
export class LabelMiddlewareFixture
    implements
        InputReceivedMiddlewareContract,
        RouteMatchedMiddlewareContract,
        RouteNotMatchedMiddlewareContract,
        RouteDispatchedMiddlewareContract,
        ThrowableCaughtMiddlewareContract,
        ProcessExitingMiddlewareContract
{
    /**
     * @param label The label that the vector gives the middleware
     * @param log   Receives the label each time the middleware runs
     */
    constructor(
        private readonly label: string,
        private readonly log: string[],
    ) {}

    /**
     * Run the handler of a stage with the middleware of a vector, and get the label of each one that ran.
     */
    static run<T extends HandlerContract>(
        input: unknown,
        handlerClass: new (container: ContainerContract, ...middleware: string[]) => T,
        call: (handler: T) => unknown,
    ): string[] {
        const { middleware, added } = input as { middleware: string[]; added: string[] };
        const log: string[] = [];
        const container = new Container();

        for (const label of ['first', 'second', 'stop']) {
            container.setSingleton(label, new LabelMiddlewareFixture(label, log));
        }

        const handler = new handlerClass(container, ...middleware);
        handler.add(...added);
        call(handler);

        return log;
    }

    inputReceived(input: InputContract, handler: InputReceivedHandlerContract): InputContract | OutputContract {
        return this.record() ? input : handler.inputReceived(input);
    }

    routeMatched(
        input: InputContract,
        route: RouteContract,
        handler: RouteMatchedHandlerContract,
    ): RouteContract | OutputContract {
        return this.record() ? route : handler.routeMatched(input, route);
    }

    routeNotMatched(
        input: InputContract,
        output: OutputContract,
        handler: RouteNotMatchedHandlerContract,
    ): OutputContract {
        return this.record() ? output : handler.routeNotMatched(input, output);
    }

    routeDispatched(
        input: InputContract,
        output: OutputContract,
        route: RouteContract,
        handler: RouteDispatchedHandlerContract,
    ): OutputContract {
        return this.record() ? output : handler.routeDispatched(input, output, route);
    }

    throwableCaught(
        input: InputContract,
        output: OutputContract,
        throwable: unknown,
        handler: ThrowableCaughtHandlerContract,
    ): OutputContract {
        return this.record() ? output : handler.throwableCaught(input, output, throwable);
    }

    processExiting(input: InputContract, output: OutputContract, handler: ProcessExitingHandlerContract): void {
        if (!this.record()) {
            handler.processExiting(input, output);
        }
    }

    /**
     * Record the label, and report whether the middleware ends the chain.
     */
    private record(): boolean {
        this.log.push(this.label);

        return this.label === 'stop';
    }
}
