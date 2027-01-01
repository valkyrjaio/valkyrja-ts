/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface ParameterVectorContract {
    readonly name: string;

    /**
     * The name of a `Regex` constant.
     */
    readonly regex: string;

    readonly cast?: { readonly type: string; readonly convert?: boolean };
    readonly isOptional?: boolean;
    readonly shouldCapture?: boolean;
    readonly default?: unknown;
    readonly value?: unknown;
}
