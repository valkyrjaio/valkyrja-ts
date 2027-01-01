/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFile } from 'node:fs/promises';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VectorAssertFixture } from '../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorConsumerExceptionFixture } from '../../Fixtures/Vector/VectorConsumerExceptionFixture.ts';
import { VectorOperationExceptionFixture } from '../../Fixtures/Vector/VectorOperationExceptionFixture.ts';

import type { TestContext } from 'vitest';
import type { VectorCaseContract } from '../../Fixtures/Vector/Contract/VectorCaseContract.ts';

const skip = vi.fn();
const context = { skip } as unknown as TestContext;

class FailedException extends Error {}

/**
 * Build a case of a component that the manifest declares, unless a field says otherwise.
 */
function caseOf(fields: Partial<VectorCaseContract>): VectorCaseContract {
    return { id: 'a-case', compare: 'exact', declared: true, ...fields };
}

/**
 * Raise an error with the given stack frames, or with no stack when there are none.
 */
function raise(error: Error, ...frames: string[]): never {
    delete error.stack;

    if (frames.length > 0) {
        error.stack = [String(error), ...frames.map((frame) => `    at ${frame}`)].join('\n');
    }

    throw error;
}

/**
 * Raise a native error the way the framework does, with a first frame outside the test tree.
 */
function raiseInFramework(): never {
    return raise(new TypeError('Not a function'), 'JSON.parse (<anonymous>)', '/framework/src/File.ts:1:1');
}

/**
 * Get the reason of the one skip that a case caused.
 */
function getGap(): string {
    expect(skip).toHaveBeenCalledOnce();

    return String(skip.mock.calls[0]?.[0]);
}

describe('VectorAssertFixture', () => {
    beforeEach(() => {
        skip.mockClear();
    });

    describe('a case of a declared component', () => {
        afterEach(() => {
            expect(skip).not.toHaveBeenCalled();
        });

        it('passes a result that equals the expected value in any key order', async () => {
            const actual = Object.assign(Object.create(null) as object, { b: [{ d: 1, c: null }], a: 'x' });

            await VectorAssertFixture.assertVector(
                caseOf({ input: 'in', expect: { a: 'x', b: [{ c: null, d: 1 }] } }),
                context,
                (input) => {
                    expect(input).toBe('in');

                    return actual;
                },
            );
        });

        it.each([
            ['a different value', { a: 1 }, { a: 2 }],
            ['an extra key', { a: 1 }, { a: 1, b: 2 }],
            ['a class instance in place of a map', {}, new Map()],
        ])('fails %s', async (_name, expected, actual) => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ expect: expected }), context, () => actual),
            ).rejects.toThrow('strictly equal');
        });

        it('compares only the listed keys of a subset', async () => {
            await VectorAssertFixture.assertVector(
                caseOf({ compare: 'subset', expect: { a: { b: 1 } } }),
                context,
                () => ({ a: { b: 1, c: 2 }, d: 3 }),
            );
        });

        it.each([
            ['a missing key', { a: 1 }, { b: 1 }],
            ['an extra element of a list', [1], [1, 2]],
            ['an extra key of an empty map', {}, { a: 1 }],
            ['a result that is not a map', { a: 1 }, 'a'],
        ])('fails a subset with %s', async (_name, expected, actual) => {
            await expect(
                VectorAssertFixture.assertVector(
                    caseOf({ compare: 'subset', expect: expected }),
                    context,
                    () => actual,
                ),
            ).rejects.toThrow('strictly equal');
        });

        it('passes a throws case on the named throwable', async () => {
            await VectorAssertFixture.assertVector(caseOf({ throws: 'FailedException' }), context, () => {
                throw new FailedException();
            });
        });

        it.each([
            ['another throwable', new FailedException('no'), 'wrong throwable: FailedException: no'],
            ['a value that is not an object', 'text', 'wrong throwable: text'],
        ])('fails a throws case on %s', async (_name, throwable, message) => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ throws: 'OtherException' }), context, () => {
                    // eslint-disable-next-line @typescript-eslint/only-throw-error -- An operation can throw any value.
                    throw throwable;
                }),
            ).rejects.toThrow(message);
        });

        it('fails a throws case that does not throw', async () => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ throws: 'FailedException' }), context, () => null),
            ).rejects.toThrow('the operation did not throw');
        });

        it.each([
            ['a throwable of the framework', (): never => raise(new FailedException())],
            ['a native error raised in the framework', raiseInFramework],
            [
                'a native error raised in an async function of the framework',
                (): never =>
                    raise(
                        new RangeError(),
                        'async open (node:internal/fs/promises:1:1)',
                        'async Promise.all (index 0)',
                        'async file:///framework/src/File.ts:1:1',
                    ),
            ],
        ])('passes a fails case on %s', async (_name, run) => {
            await VectorAssertFixture.assertVector(caseOf({ fails: true }), context, run);
        });

        it('fails a fails case that returns a value', async () => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ fails: true }), context, () => ({ a: 1 })),
            ).rejects.toThrow('it returned { a: 1 }');
        });

        it.each([{ throws: 'VectorOperationExceptionFixture' }, { fails: true }, { expect: null }])(
            'fails an operation that the port does not have, for %j',
            async (fields) => {
                await expect(
                    VectorAssertFixture.assertVector(caseOf(fields), context, () =>
                        VectorAssertFixture.unsupported('no Thing.run'),
                    ),
                ).rejects.toThrow(VectorOperationExceptionFixture);
            },
        );
    });

    describe('a case of a component that is not declared', () => {
        it('passes a result that equals the expected value', async () => {
            await VectorAssertFixture.assertVector(caseOf({ declared: false, expect: 1 }), context, () => 1);

            expect(skip).not.toHaveBeenCalled();
        });

        it('skips a difference as a gap that shows both values', async () => {
            await VectorAssertFixture.assertVector(caseOf({ declared: false, expect: 1 }), context, () => 2);

            expect(getGap()).toMatch(/^Gap: parity\.json does not declare this component\..*Actual: 2 Expected: 1$/s);
        });

        it.each([{ throws: 'FailedException' }, { fails: true }, { expect: null }])(
            'skips an operation that the port does not have, for %j',
            async (fields) => {
                await VectorAssertFixture.assertVector(caseOf({ ...fields, declared: false }), context, () =>
                    VectorAssertFixture.unsupported('no Thing.run'),
                );

                expect(getGap()).toContain('This port does not implement the operation: no Thing.run');
            },
        );

        it('shows a deep difference in full', async () => {
            await VectorAssertFixture.assertVector(caseOf({ declared: false, expect: [[[[['a']]]]] }), context, () => [
                [[[['b']]]],
            ]);

            expect(getGap()).toContain("Actual: [ [ [ [ [ 'b' ] ] ] ] ] Expected: [ [ [ [ [ 'a' ] ] ] ] ]");
        });

        it('skips a result that JSON cannot hold as a gap', async () => {
            const actual: { self?: unknown } = new (class Cyclic {
                self: unknown = this;
            })();

            await VectorAssertFixture.assertVector(caseOf({ declared: false, expect: 1 }), context, () => actual);

            expect(getGap()).toContain('[Circular');
        });

        it('skips an operation that did not throw, with no values to show', async () => {
            await VectorAssertFixture.assertVector(
                caseOf({ declared: false, throws: 'FailedException' }),
                context,
                () => 1,
            );

            expect(getGap()).toMatch(/the operation did not throw$/);
        });

        it('skips a native error raised in the framework', async () => {
            await VectorAssertFixture.assertVector(caseOf({ declared: false, expect: 1 }), context, raiseInFramework);

            expect(getGap()).toContain('TypeError: Not a function');
        });
    });

    describe.each([{ declared: true }, { declared: false }])('a defect of the test, for %j', ({ declared }) => {
        it('says that the origin of an error with no file is unknown', async () => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ declared, expect: 1 }), context, () =>
                    raise(new Error('defect')),
                ),
            ).rejects.toThrow('The error names no file, so it counts as a defect of the test: Error: defect');
        });

        it('fails a case that names no outcome', async () => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ declared }), context, () => undefined),
            ).rejects.toThrow('The case `a-case` names no outcome');
            expect(skip).not.toHaveBeenCalled();
        });

        const defects: [string, () => unknown][] = [
            [
                'a consumer exception',
                (): never => {
                    throw new VectorConsumerExceptionFixture('defect');
                },
            ],
            ['a type error', (): unknown => (undefined as unknown as { defect: () => unknown }).defect()],
            ...[Error, ReferenceError, RangeError, URIError, EvalError].map((native): [string, () => never] => [
                `an error of the class ${native.name}`,
                (): never => {
                    throw new native('defect');
                },
            ]),
            ['an error with no stack', (): never => raise(new TypeError('defect'))],
            [
                'an assertion',
                (): void => {
                    expect('defect').toBe('');
                },
            ],
            ['a DOM exception', (): unknown => structuredClone(() => 'defect')],
            [
                'an error of several promises',
                async (): Promise<unknown> => Promise.any([Promise.reject(new Error('defect'))]),
            ],
            [
                'an error that a file read raises among several promises',
                async (): Promise<unknown> => await Promise.all([readFile('/defect')]),
            ],
            ['an error that a built-in raises', (): unknown => JSON.parse('defect')],
            ['an error that a node module raises', (): unknown => new URL('defect')],
        ];

        describe.each([{ throws: 'TypeError' }, { fails: true }, { expect: null }])('and for %j', (fields) => {
            it.each(defects)('fails %s', async (_name, run) => {
                await expect(
                    VectorAssertFixture.assertVector(caseOf({ ...fields, declared }), context, run),
                ).rejects.toThrow(VectorConsumerExceptionFixture);
                expect(skip).not.toHaveBeenCalled();
            });
        });
    });

    describe('named values', () => {
        enum Color {
            RED = 1,
        }

        it('returns the value that a name holds', () => {
            expect(VectorAssertFixture.getNamedValue(Color, 'RED')).toBe(Color.RED);
        });

        it.each(['BLUE', 'toString', '1', undefined])('fails an undeclared component for the name %s', async (name) => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ declared: false, expect: null }), context, () =>
                    VectorAssertFixture.getNamedValue(Color, name),
                ),
            ).rejects.toThrow(
                new VectorConsumerExceptionFixture(`No enum case or constant has the name \`${String(name)}\``),
            );
            expect(skip).not.toHaveBeenCalled();
        });
    });

    describe('steps', () => {
        const target = {
            add: (left = 1, right = 1): number => left + right,
            later: async (value: number): Promise<number> => Promise.resolve(value),
            fail: (): never => raise(new FailedException('failed')),
            reject: async (): Promise<never> => Promise.reject(new FailedException('rejected')),
            defect: (): never => {
                throw new VectorConsumerExceptionFixture('defect');
            },
            assert: (): void => {
                expect('defect').toBe('');
            },
        };

        it('returns the result of each step', () => {
            expect(
                VectorAssertFixture.runVectorSteps(target, [{ call: 'add' }, { call: 'add', args: [2, 3] }]),
            ).toStrictEqual([2, 5]);
        });

        it('projects the result of each step', () => {
            expect(
                VectorAssertFixture.runVectorSteps(
                    target,
                    [{ call: 'add' }],
                    (call, result) => `${call} ${String(result)}`,
                ),
            ).toStrictEqual(['add 2']);
        });

        it('waits for each step', async () => {
            await expect(
                VectorAssertFixture.runVectorStepsAsync(target, [{ call: 'later', args: [4] }, { call: 'add' }]),
            ).resolves.toStrictEqual([4, 2]);
            await expect(
                VectorAssertFixture.runVectorStepsAsync(target, [{ call: 'later', args: [4] }], (call) => call),
            ).resolves.toStrictEqual(['later']);
        });

        it('rethrows what the last step throws', async () => {
            expect(() => VectorAssertFixture.runVectorSteps(target, [{ call: 'fail' }])).toThrow(FailedException);
            await expect(VectorAssertFixture.runVectorStepsAsync(target, [{ call: 'reject' }])).rejects.toThrow(
                FailedException,
            );
        });

        it('turns a throw before the last step into a failure that satisfies no case', async () => {
            expect(() => VectorAssertFixture.runVectorSteps(target, [{ call: 'fail' }, { call: 'add' }])).toThrow(
                new VectorOperationExceptionFixture(
                    'Step 0 `fail` threw before the last step: FailedException: failed',
                ),
            );
            await expect(
                VectorAssertFixture.runVectorStepsAsync(target, [{ call: 'reject' }, { call: 'add' }]),
            ).rejects.toThrow(VectorOperationExceptionFixture);
        });

        it.each(['defect', 'assert'])('keeps a defect of the test before the last step, for %s', async (call) => {
            await expect(
                VectorAssertFixture.assertVector(caseOf({ declared: false, expect: null }), context, () =>
                    VectorAssertFixture.runVectorSteps(target, [{ call }, { call: 'add' }]),
                ),
            ).rejects.toThrow(VectorConsumerExceptionFixture);
            expect(skip).not.toHaveBeenCalled();
        });

        it('reports a method that the port does not have', () => {
            expect(() => VectorAssertFixture.runVectorSteps(target, [{ call: 'missing' }])).toThrow(
                new VectorOperationExceptionFixture(
                    'This port does not implement the operation: step 0 calls `missing`, which does not exist',
                ),
            );
        });
    });
});
