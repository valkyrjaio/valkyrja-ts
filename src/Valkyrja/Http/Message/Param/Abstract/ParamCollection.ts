/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ParamCollectionContract } from '../Contract/ParamCollectionContract.ts';
import { ObjectFactory } from '../../../../Type/Object/Factory/ObjectFactory.ts';

export abstract class ParamCollection<V = unknown> implements ParamCollectionContract<V> {
    protected params: Record<string, V>;

    constructor(params: Record<string, V> = {}) {
        this.params = params;
    }

    /**
     * Create a collection from data, with a nested collection for each object and each array.
     */
    static fromArray<C extends ParamCollection>(this: new (params: Record<string, unknown>) => C, data: object): C {
        const nest = (value: unknown): unknown =>
            typeof value === 'object' && value !== null ? new this(nestAll(value)) : value;
        const nestAll = (values: object): Record<string, unknown> =>
            Object.fromEntries(Object.entries(values).map(([name, value]) => [name, nest(value)]));

        return new this(nestAll(data));
    }

    has(key: string): boolean {
        return Object.hasOwn(this.params, key);
    }

    get(key: string): V | undefined {
        return this.has(key) ? this.params[key] : undefined;
    }

    getValues(key: string): unknown[] {
        if (!this.has(key)) {
            return [];
        }

        const value = this.params[key];

        return value instanceof ParamCollection && value.isList() ? Object.values(value.params) : [value];
    }

    getAll(): Record<string, V> {
        return { ...this.params };
    }

    getOnly(...keys: string[]): Record<string, V> {
        const result: Record<string, V> = {};
        for (const [k, v] of Object.entries(this.params)) {
            if (keys.includes(k)) {
                result[k] = v;
            }
        }
        return result;
    }

    getAllExcept(...keys: string[]): Record<string, V> {
        const result: Record<string, V> = {};
        for (const [k, v] of Object.entries(this.params)) {
            if (!keys.includes(k)) {
                result[k] = v;
            }
        }
        return result;
    }

    with(params: Record<string, V>): this {
        const clone = ObjectFactory.clone(this);
        clone.params = params;
        return clone;
    }

    withAdded(params: Record<string, V>): this {
        const clone = ObjectFactory.clone(this);
        clone.params = { ...this.params, ...params };
        return clone;
    }

    /**
     * Determine whether the names count up from zero, as the names of an array do.
     */
    protected isList(): boolean {
        return Object.keys(this.params).every((name, index) => name === String(index));
    }
}
