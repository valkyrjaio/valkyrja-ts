/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import { Input } from '../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { EmptyOutput } from '../../../../../src/Valkyrja/Cli/Interaction/Output/EmptyOutput.ts';
import { OutputFactory } from '../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { InputReceivedHandler } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/InputReceivedHandler.ts';
import { ProcessExitingHandler } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/ProcessExitingHandler.ts';
import { ThrowableCaughtHandler } from '../../../../../src/Valkyrja/Cli/Middleware/Handler/ThrowableCaughtHandler.ts';
import { RouteCollection } from '../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { Router } from '../../../../../src/Valkyrja/Cli/Routing/Dispatcher/Router.ts';
import { RouteDispatchedHandler } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteDispatchedHandler.ts';
import { RouteMatchedHandler } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { RouteNotMatchedHandler } from '../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteNotMatchedHandler.ts';
import { InputHandler } from '../../../../../src/Valkyrja/Cli/Server/Handler/InputHandler.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { RouteVectorFixture } from './RouteVectorFixture.ts';

import type { InputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import type { OutputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { InputReceivedMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/InputReceivedMiddlewareContract.ts';
import type { ProcessExitingMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/ProcessExitingMiddlewareContract.ts';
import type { ThrowableCaughtMiddlewareContract } from '../../../../../src/Valkyrja/Cli/Middleware/Contract/ThrowableCaughtMiddlewareContract.ts';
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
import type { StageInputVectorContract } from './Contract/StageInputVectorContract.ts';

/**
 * The middleware at every stage of a Cli vector, which records the caller of the input that each later stage receives.
 */
export class StageInputMiddlewareFixture
    implements
        InputReceivedMiddlewareContract,
        RouteMatchedMiddlewareContract,
        RouteNotMatchedMiddlewareContract,
        RouteDispatchedMiddlewareContract,
        ThrowableCaughtMiddlewareContract,
        ProcessExitingMiddlewareContract
{
    private static readonly id = 'stage-input-middleware';

    /**
     * The caller of the input that each stage received, by the name of the stage.
     */
    private readonly stages: Record<string, string> = {};

    /**
     * @param arrival What the middleware does with the input that arrives
     */
    constructor(private readonly arrival: StageInputVectorContract['arrival']) {}

    /**
     * Run one input through the server handler, and get the caller that each later stage received.
     */
    static run(input: unknown): Record<string, string> {
        const { arrival, route } = input as StageInputVectorContract;
        const id = StageInputMiddlewareFixture.id;
        const middleware = new StageInputMiddlewareFixture(arrival);
        const container = new Container();
        container.setSingleton(id, middleware);

        const collection = new RouteCollection();

        if (route !== 'missing') {
            collection.add(
                RouteVectorFixture.createRoute('run', () => {
                    if (route === 'throws') {
                        throw new Error('The route handler threw');
                    }

                    return new EmptyOutput();
                }),
            );
        }

        // Every output that the framework creates writes nothing.
        const outputFactory = new OutputFactory();
        outputFactory.createOutput = (exitCode, ...messages): OutputContract =>
            outputFactory.createEmptyOutput(exitCode, ...messages);

        const throwableCaughtHandler = new ThrowableCaughtHandler(container, id);
        const processExitingHandler = new ProcessExitingHandler(container, id);
        const router = new Router(
            container,
            collection,
            outputFactory,
            throwableCaughtHandler,
            new RouteMatchedHandler(container, id),
            new RouteNotMatchedHandler(container, id),
            new RouteDispatchedHandler(container, id),
            processExitingHandler,
        );

        new InputHandler(
            container,
            router,
            new InputReceivedHandler(container, id),
            throwableCaughtHandler,
            processExitingHandler,
            undefined,
            outputFactory,
        ).run(new Input('arrived', 'run'));

        return middleware.stages;
    }

    inputReceived(input: InputContract, handler: InputReceivedHandlerContract): InputContract | OutputContract {
        switch (this.arrival) {
            case 'passes':
                return handler.inputReceived(input);
            case 'replaces':
                return handler.inputReceived(new Input('replaced', input.getCommandName()));
            case 'answers':
                return new EmptyOutput();
            case 'throws':
                throw new Error('The middleware threw');
        }
    }

    routeMatched(
        input: InputContract,
        route: RouteContract,
        handler: RouteMatchedHandlerContract,
    ): RouteContract | OutputContract {
        this.stages['RouteMatched'] = input.getCaller();

        return handler.routeMatched(input, route);
    }

    routeNotMatched(
        input: InputContract,
        output: OutputContract,
        handler: RouteNotMatchedHandlerContract,
    ): OutputContract {
        this.stages['RouteNotMatched'] = input.getCaller();

        return handler.routeNotMatched(input, output);
    }

    routeDispatched(
        input: InputContract,
        output: OutputContract,
        route: RouteContract,
        handler: RouteDispatchedHandlerContract,
    ): OutputContract {
        this.stages['RouteDispatched'] = input.getCaller();

        return handler.routeDispatched(input, output, route);
    }

    throwableCaught(
        input: InputContract,
        output: OutputContract,
        throwable: unknown,
        handler: ThrowableCaughtHandlerContract,
    ): OutputContract {
        this.stages['ThrowableCaught'] = input.getCaller();

        return handler.throwableCaught(input, output, throwable);
    }

    processExiting(input: InputContract, output: OutputContract, handler: ProcessExitingHandlerContract): void {
        this.stages['ProcessExiting'] = input.getCaller();

        handler.processExiting(input, output);
    }
}
