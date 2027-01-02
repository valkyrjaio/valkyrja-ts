/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';

import { CodeTrees } from '@valkyrjaio/ci-forseti/Vector/CodeTrees.ts';
import { VectorInput } from '@valkyrjaio/ci-forseti/Vector/VectorInput.ts';
import { VectorReporter } from '@valkyrjaio/ci-forseti/Vector/VectorReporter.ts';
import { VectorRunner } from '@valkyrjaio/ci-forseti/Vector/VectorRunner.ts';

import { VectorLoaderFixture } from './VectorLoaderFixture.ts';

import type { Outcome } from '@valkyrjaio/ci-forseti/Outcome/Data/Outcome.ts';
import type { VectorCase } from '@valkyrjaio/ci-forseti/Vector/Data/VectorCase.ts';
import type { VectorStep } from '@valkyrjaio/ci-forseti/Vector/Data/VectorStep.ts';
import type { TestContext } from 'vitest';

/**
 * Asserts the cases of a test vector against the code of this port.
 */
export class VectorAssertFixture {
    /**
     * The runner that knows the source and the tests of this repository.
     */
    static readonly runner = new VectorRunner(
        new CodeTrees(fileURLToPath(new URL('../../../../src/', import.meta.url)), [
            fileURLToPath(new URL('../../../', import.meta.url)),
        ]),
    );

    /**
     * Run one vector case against a closure that calls this port's code and projects the result.
     *
     * @param vectorCase The case, as VectorLoaderFixture.provide() returns it
     * @param context    The context of the running test, which skips a gap
     * @param run        Calls the code with the input, and returns the projected result
     */
    static async assertVector(
        vectorCase: VectorCase,
        context: TestContext,
        run: (input: unknown) => unknown,
    ): Promise<void> {
        await VectorAssertFixture.createReporter().assertVector(vectorCase, context, run);
    }

    /**
     * Report the outcome of a check of the manifest.
     */
    static assertOutcome(outcome: Outcome, context: TestContext): void {
        VectorAssertFixture.createReporter().assertOutcome(outcome, context);
    }

    /**
     * Fail a case because this port has no code for the operation.
     */
    static unsupported(reason: string): never {
        return VectorRunner.unsupported(reason);
    }

    /**
     * Get the value of the enum case or the constant that a vector names, and fail the test for an unknown name.
     */
    static getNamedValue<T extends object>(values: T, name: unknown): T[keyof T] {
        // An enum of numbers also holds each number as a key, and a number is no name.
        const names = Object.entries(values).filter(([key]) => !/^-?\d/.test(key));

        return VectorInput.name(name, Object.fromEntries(names) as Record<string, T[keyof T]>);
    }

    /**
     * Run each step of a sequence on one object, waiting for each step, and return the result of each step.
     *
     * @param target  The object that receives each call
     * @param steps   The steps of the case
     * @param project Projects the result of one call
     */
    static async runVectorSteps(
        target: object,
        steps: unknown,
        project: (call: string, result: unknown) => unknown = (_call: string, result: unknown): unknown => result,
    ): Promise<unknown[]> {
        return await VectorAssertFixture.runner.runSteps(
            steps,
            (step) => VectorAssertFixture.callVectorStep(target, step),
            (step, result) => project(step.call, result),
        );
    }

    /**
     * Call the method of an object that a step names.
     */
    static callVectorStep(target: object, step: VectorStep): unknown {
        const method = (target as Record<string, unknown>)[step.call];

        if (typeof method !== 'function') {
            VectorAssertFixture.unsupported(`a step calls \`${step.call}\`, which does not exist`);
        }

        return (method as (...args: unknown[]) => unknown).apply(target, [...step.args]);
    }

    /**
     * Create the reporter of this repository.
     */
    private static createReporter(): VectorReporter {
        return new VectorReporter(VectorLoaderFixture.create(), VectorAssertFixture.runner);
    }
}
