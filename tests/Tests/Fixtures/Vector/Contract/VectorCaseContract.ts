/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface VectorCaseContract {
    /**
     * The case id, a sentence in kebab case.
     */
    readonly id: string;

    /**
     * The input, with each fixture reference replaced by the path of a fresh copy of the fixture.
     */
    readonly input?: unknown;

    /**
     * The projected result that the operation must produce.
     */
    readonly expect?: unknown;

    /**
     * The name of the throwable that the operation must throw.
     */
    readonly throws?: string;

    /**
     * Whether the operation must fail, with no throwable named.
     */
    readonly fails?: boolean;

    /**
     * How the result compares with expect: in full, or only the fields that expect lists.
     */
    readonly compare: 'exact' | 'subset';

    /**
     * Whether parity.json declares the component of the operation.
     */
    readonly declared: boolean;
}
