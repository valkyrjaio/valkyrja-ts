/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface VectorStepContract {
    /**
     * The name of the method that the step calls.
     */
    readonly call: string;

    /**
     * The arguments of the call.
     */
    readonly args?: unknown[];
}
