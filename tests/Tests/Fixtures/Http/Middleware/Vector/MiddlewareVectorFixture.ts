/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { VectorAssertFixture } from '../../../Vector/VectorAssertFixture.ts';
import { FirstMiddlewareFixture } from './FirstMiddlewareFixture.ts';
import { MiddlewareRunRecorderFixture } from './MiddlewareRunRecorderFixture.ts';
import { SecondMiddlewareFixture } from './SecondMiddlewareFixture.ts';
import { ShortCircuitMiddlewareFixture } from './ShortCircuitMiddlewareFixture.ts';

import type { ContainerContract } from '../../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { MiddlewareFixture } from './Abstract/MiddlewareFixture.ts';
import type { MiddlewareVectorContract } from './Contract/MiddlewareVectorContract.ts';

type MiddlewareClass = new (...args: unknown[]) => MiddlewareFixture;

/**
 * Runs a middleware handler with the middleware that a vector names.
 */
export class MiddlewareVectorFixture {
    private static readonly middleware = {
        FirstMiddlewareFixture,
        SecondMiddlewareFixture,
        ShortCircuitMiddlewareFixture,
    };

    /**
     * Run a handler, and get the middleware that ran and what the run gave.
     */
    static run<Handler extends { add: (...middleware: MiddlewareClass[]) => void }, Result>(
        input: unknown,
        handlerClass: new (container: ContainerContract, ...middleware: MiddlewareClass[]) => Handler,
        run: (handler: Handler) => Result,
    ): { ran: string[]; result: Result } {
        const { middleware, added } = input as MiddlewareVectorContract;
        const recorder = new MiddlewareRunRecorderFixture();
        const handler = new handlerClass(
            MiddlewareVectorFixture.createContainer(recorder),
            ...MiddlewareVectorFixture.getMiddleware(middleware),
        );

        for (const ids of added) {
            handler.add(...MiddlewareVectorFixture.getMiddleware(ids));
        }

        const result = run(handler);

        return { ran: recorder.ran, result };
    }

    /**
     * Create a container that binds each middleware with one recorder.
     */
    private static createContainer(recorder: MiddlewareRunRecorderFixture): Container {
        const container = new Container();

        for (const middleware of Object.values(MiddlewareVectorFixture.middleware)) {
            container.bind(middleware.name, () => new middleware(recorder));
        }

        return container;
    }

    /**
     * Get the middleware that the ids of a vector name.
     */
    private static getMiddleware(ids: string[]): MiddlewareClass[] {
        return ids.map(
            (id) => VectorAssertFixture.getNamedValue(MiddlewareVectorFixture.middleware, id) as MiddlewareClass,
        );
    }
}
