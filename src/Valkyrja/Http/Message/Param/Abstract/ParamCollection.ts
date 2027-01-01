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
    protected list: boolean = false;

    constructor(params: Record<string, V> = {}) {
        this.params = params;
    }

    /**
     * Create a collection from data, with a nested collection for each object and each array.
     */
    static fromArray<C extends ParamCollection>(this: new (params: Record<string, unknown>) => C, data: object): C {
        const nest = (value: unknown): unknown =>
            typeof value === 'object' && value !== null ? nestAll(value) : value;
        const nestAll = (values: object): C => {
            const nested = new this(
                Object.fromEntries(Object.entries(values).map(([name, value]) => [name, nest(value)])),
            );
            nested.list = Array.isArray(values);

            return nested;
        };

        return nestAll(data);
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

        return value instanceof ParamCollection && value.list ? Object.values(value.params) : [value];
    }

    getAll(): Record<string, V> {
        return { ...this.params };
    }

    getOnly(...keys: string[]): Record<string, V> {
        return Object.fromEntries(Object.entries(this.params).filter(([name]) => keys.includes(name)));
    }

    getAllExcept(...keys: string[]): Record<string, V> {
        return Object.fromEntries(Object.entries(this.params).filter(([name]) => !keys.includes(name)));
    }

    with(params: Record<string, V>): this {
        const clone = ObjectFactory.clone(this);
        clone.params = params;
        clone.list = false;
        return clone;
    }

    withAdded(params: Record<string, V>): this {
        const clone = ObjectFactory.clone(this);
        clone.params = { ...this.params, ...params };
        clone.list = this.list && Object.keys(clone.params).every((name, position) => name === String(position));
        return clone;
    }
}
