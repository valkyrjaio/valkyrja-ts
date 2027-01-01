/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface ListParamCollectionContract {
    has(key: string): boolean;
    get(key: string): string | undefined;
    getValues(key: string): string[];
    getAll(): Record<string, string[]>;
    getOnly(...keys: string[]): Record<string, string[]>;
    getAllExcept(...keys: string[]): Record<string, string[]>;
    with(params: Record<string, string[]>): this;
    withAdded(params: Record<string, string[]>): this;
}
