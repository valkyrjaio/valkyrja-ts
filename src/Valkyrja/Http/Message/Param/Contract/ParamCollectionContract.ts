/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface ParamCollectionContract<V = unknown> {
    has(key: string): boolean;
    get(key: string): V | undefined;
    getValues(key: string): unknown[];
    getAll(): Record<string, V>;
    getOnly(...keys: string[]): Record<string, V>;
    getAllExcept(...keys: string[]): Record<string, V>;
    with(params: Record<string, V>): this;
    withAdded(params: Record<string, V>): this;
}
