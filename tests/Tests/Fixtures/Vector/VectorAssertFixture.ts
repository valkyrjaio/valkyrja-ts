/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';

import { expect } from 'vitest';

import { VectorConsumerExceptionFixture } from './VectorConsumerExceptionFixture.ts';
import { VectorOperationExceptionFixture } from './VectorOperationExceptionFixture.ts';

import type { VectorCaseContract } from './Contract/VectorCaseContract.ts';
import type { VectorStepContract } from './Contract/VectorStepContract.ts';
import type { TestContext } from 'vitest';

/**
 * Asserts the cases of a test vector against the code of this port.
 */
export class VectorAssertFixture {
    /**
     * The directory of the test tree, which tells a defect of a test from a failure of the operation.
     */
    private static readonly testsDirectory = fileURLToPath(new URL('../../', import.meta.url));

    /**
     * Run one vector case against a closure that calls this port's code and projects the result.
     *
     * @param vectorCase The case, as VectorLoaderFixture.provide() returns it
     * @param context    The context of the running test, which skips a gap
     * @param run        Calls the code with the input, and returns the projected result. The projection must
     *                   accept a wrong result, because an error that it raises is a defect of the test
     */
    static async assertVector(
        vectorCase: VectorCaseContract,
        context: TestContext,
        run: (input: unknown) => unknown,
    ): Promise<void> {
        if (vectorCase.declared) {
            await VectorAssertFixture.assertVectorCase(vectorCase, run);

            return;
        }

        // A component that parity.json does not declare is a gap: its failures are reported, not failed.
        try {
            await VectorAssertFixture.assertVectorCase(vectorCase, run);
        } catch (throwable: unknown) {
            // A defect of the test is not a gap of the port, and a skip would hide it.
            if (throwable instanceof VectorConsumerExceptionFixture) {
                throw throwable;
            }

            context.skip(
                `Gap: parity.json does not declare this component. ${VectorAssertFixture.describeGap(throwable)}`,
            );
        }
    }

    /**
     * Fail a case because this port has no code for the operation.
     */
    static unsupported(reason: string): never {
        throw new VectorOperationExceptionFixture(`This port does not implement the operation: ${reason}`);
    }

    /**
     * Get the value of the enum case or the constant that a vector names, and fail the test for an unknown name.
     */
    static getNamedValue<T extends object>(values: T, name: unknown): T[keyof T] {
        // An enum of numbers also holds each number as a key, and a number is no name.
        if (typeof name !== 'string' || /^-?\d/.test(name) || !Object.hasOwn(values, name)) {
            throw new VectorConsumerExceptionFixture(`No enum case or constant has the name \`${String(name)}\``);
        }

        return values[name as keyof T];
    }

    /**
     * Run each step of a sequence on one object, and return the result of each step.
     *
     * @param target  The object that receives each call
     * @param steps   The steps of the case
     * @param project Projects the result of one call
     */
    static runVectorSteps(
        target: object,
        steps: VectorStepContract[],
        project: (call: string, result: unknown) => unknown = (_call: string, result: unknown): unknown => result,
    ): unknown[] {
        return steps.map((step, index): unknown =>
            project(
                step.call,
                VectorAssertFixture.runVectorStep(target, step, index, steps.length - 1, (call: () => unknown) =>
                    call(),
                ),
            ),
        );
    }

    /**
     * Run each step of a sequence on one object, waiting for each step, and return the result of each step.
     *
     * @param target  The object that receives each call
     * @param steps   The steps of the case
     * @param project Projects the result of one call
     */
    static async runVectorStepsAsync(
        target: object,
        steps: VectorStepContract[],
        project: (call: string, result: unknown) => unknown = (_call: string, result: unknown): unknown => result,
    ): Promise<unknown[]> {
        const results: unknown[] = [];

        for (const [index, step] of steps.entries()) {
            results.push(
                project(
                    step.call,
                    await VectorAssertFixture.runVectorStep(
                        target,
                        step,
                        index,
                        steps.length - 1,
                        async (call: () => unknown): Promise<unknown> => await call(),
                    ),
                ),
            );
        }

        return results;
    }

    /**
     * Run one step of a sequence, and turn a throw before the last step into a failure of its own.
     */
    private static runVectorStep<T>(
        target: object,
        step: VectorStepContract,
        index: number,
        last: number,
        invoke: (call: () => unknown) => T,
    ): T {
        const method = (target as Record<string, unknown>)[step.call];

        if (typeof method !== 'function') {
            VectorAssertFixture.unsupported(`step ${String(index)} calls \`${step.call}\`, which does not exist`);
        }

        const fail = (throwable: unknown): never => {
            // A throws or fails case applies to the last step only, so an earlier throw is a failure of its own.
            if (index === last || VectorAssertFixture.isConsumerError(throwable)) {
                throw throwable;
            }

            throw new VectorOperationExceptionFixture(
                `Step ${String(index)} \`${step.call}\` threw before the last step: ${VectorAssertFixture.describe(throwable)}`,
                { cause: throwable },
            );
        };

        try {
            const result = invoke((): unknown =>
                (method as (...args: unknown[]) => unknown).apply(target, step.args ?? []),
            );

            return result instanceof Promise ? (result.catch(fail) as T) : result;
        } catch (throwable: unknown) {
            return fail(throwable);
        }
    }

    /**
     * Run one vector case, and fail when the result differs from the case.
     */
    private static async assertVectorCase(
        vectorCase: VectorCaseContract,
        run: (input: unknown) => unknown,
    ): Promise<void> {
        const input = vectorCase.input;

        if (vectorCase.throws === undefined && vectorCase.fails !== true && !('expect' in vectorCase)) {
            throw new VectorConsumerExceptionFixture(`The case \`${vectorCase.id}\` names no outcome`);
        }

        if (vectorCase.throws !== undefined) {
            let threw: unknown = undefined;
            let didThrow = false;

            try {
                await VectorAssertFixture.callOperation(run, input);
            } catch (throwable: unknown) {
                threw = throwable;
                didThrow = true;
            }

            if (!didThrow) {
                expect.fail(`Expected \`${vectorCase.throws}\`, and the operation did not throw`);
            }

            VectorAssertFixture.requireOperationThrew(threw);
            expect(
                VectorAssertFixture.nameOf(threw),
                `The operation threw the wrong throwable: ${VectorAssertFixture.describe(threw)}`,
            ).toBe(vectorCase.throws);

            return;
        }

        if (vectorCase.fails === true) {
            let result: unknown;

            try {
                result = await VectorAssertFixture.callOperation(run, input);
            } catch (throwable: unknown) {
                VectorAssertFixture.requireOperationThrew(throwable);

                return;
            }

            expect.fail(`Expected the operation to fail, and it returned ${VectorAssertFixture.show(result)}`);
        }

        let actual = await VectorAssertFixture.callOperation(run, input);

        if (vectorCase.compare === 'subset') {
            actual = VectorAssertFixture.subsetOf(vectorCase.expect, actual);
        }

        expect(VectorAssertFixture.normalize(actual)).toStrictEqual(VectorAssertFixture.normalize(vectorCase.expect));
    }

    /**
     * Run the closure of a consumer, and mark a defect of the test, which never satisfies a case.
     */
    private static async callOperation(run: (input: unknown) => unknown, input: unknown): Promise<unknown> {
        try {
            return await run(input);
        } catch (throwable: unknown) {
            if (
                throwable instanceof VectorConsumerExceptionFixture ||
                !VectorAssertFixture.isConsumerError(throwable)
            ) {
                throw throwable;
            }

            const reason =
                VectorAssertFixture.getFileFrame(throwable) === undefined
                    ? 'The error names no file, so it counts as a defect of the test'
                    : 'The test itself failed, not the operation';

            throw new VectorConsumerExceptionFixture(`${reason}: ${VectorAssertFixture.describe(throwable)}`, {
                cause: throwable,
            });
        }
    }

    /**
     * Rethrow a failure of the harness, because only a throwable of the operation satisfies a case.
     */
    private static requireOperationThrew(throwable: unknown): void {
        if (
            throwable instanceof VectorConsumerExceptionFixture ||
            throwable instanceof VectorOperationExceptionFixture
        ) {
            throw throwable;
        }
    }

    /**
     * Get the class name of a throwable.
     */
    private static nameOf(throwable: unknown): string {
        return throwable instanceof Object ? throwable.constructor.name : typeof throwable;
    }

    /**
     * Show a whole value on one line, including a value that JSON cannot hold.
     */
    private static show(value: unknown): string {
        return inspect(value, { depth: null, maxArrayLength: null, breakLength: Infinity, compact: true });
    }

    /**
     * Describe a throwable for a failure message.
     */
    private static describe(throwable: unknown): string {
        return throwable instanceof Error
            ? `${VectorAssertFixture.nameOf(throwable)}: ${throwable.message}`
            : String(throwable);
    }

    /**
     * Report whether a throwable comes from the test rather than from the operation under test.
     */
    private static isConsumerError(throwable: unknown): throwable is Error {
        if (throwable instanceof VectorConsumerExceptionFixture) {
            return true;
        }

        // The framework does not assert, so an assertion that fails while the closure runs is a defect of the test.
        if (throwable instanceof Error && throwable.name === 'AssertionError') {
            return true;
        }

        // An error that the framework does not throw on purpose; a framework throwable extends Error itself.
        const nativeErrors = [
            TypeError,
            ReferenceError,
            RangeError,
            SyntaxError,
            URIError,
            EvalError,
            AggregateError,
            DOMException,
        ];

        if (
            !(throwable instanceof Error) ||
            (throwable.constructor !== Error && !nativeErrors.some((native) => throwable instanceof native))
        ) {
            return false;
        }

        // An error raised in the framework is the operation failing; one raised in the tests is a defect of the test.
        // With no frame that names a file the origin is unknown, and a failure is visible where a gap is not.
        const frame = VectorAssertFixture.getFileFrame(throwable);

        return frame === undefined || frame.includes(VectorAssertFixture.testsDirectory);
    }

    /**
     * Get the first stack frame that names a file, because a built-in reports frames of its own first.
     */
    private static getFileFrame(error: Error): string | undefined {
        return (error.stack ?? '')
            .split('\n')
            .find((line) => /^\s*at (?:.*\()?(?:async )?(?:file:\/\/|\/|[A-Za-z]:[\\/]).*:\d+:\d+\)?$/.test(line));
    }

    /**
     * Keep only the keys of the actual result that the expected result lists.
     */
    private static subsetOf(expected: unknown, actual: unknown): unknown {
        // A list and an empty map compare in full, so an extra element or key still fails.
        if (
            !VectorAssertFixture.isMap(expected) ||
            !VectorAssertFixture.isMap(actual) ||
            Object.keys(expected).length === 0
        ) {
            return actual;
        }

        const subset: Record<string, unknown> = {};

        for (const [key, value] of Object.entries(expected)) {
            if (key in actual) {
                subset[key] = VectorAssertFixture.subsetOf(value, actual[key]);
            }
        }

        return subset;
    }

    /**
     * Sort the keys of every map, so that two maps compare equal regardless of key order.
     */
    private static normalize(value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map((item: unknown): unknown => VectorAssertFixture.normalize(item));
        }

        if (!VectorAssertFixture.isMap(value)) {
            return value;
        }

        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map((key): [string, unknown] => [key, VectorAssertFixture.normalize(value[key])]),
        );
    }

    /**
     * Describe a gap, with both values when a comparison failed, so the note shows what drifted.
     */
    private static describeGap(throwable: unknown): string {
        if (
            !(throwable instanceof Error) ||
            !('actual' in throwable) ||
            !('expected' in throwable) ||
            (throwable.actual === undefined && throwable.expected === undefined)
        ) {
            return VectorAssertFixture.describe(throwable);
        }

        return `${VectorAssertFixture.describe(throwable)} Actual: ${VectorAssertFixture.show(throwable.actual)} Expected: ${VectorAssertFixture.show(throwable.expected)}`;
    }

    /**
     * Report whether a value is a plain map of named fields.
     */
    private static isMap(value: unknown): value is Record<string, unknown> {
        // A class instance, a Map or a Promise is not neutral data, so it keeps its type and fails the comparison.
        if (value === null || typeof value !== 'object') {
            return false;
        }

        const prototype: unknown = Object.getPrototypeOf(value);

        return prototype === Object.prototype || prototype === null;
    }
}
