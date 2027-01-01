/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ListParamCollectionContract } from '../Contract/ListParamCollectionContract.ts';
import { HttpMessageInvalidParamException } from '../../Throwable/Exception/HttpMessageInvalidParamException.ts';
import { ObjectFactory } from '../../../../Type/Object/Factory/ObjectFactory.ts';

export abstract class ListParamCollection implements ListParamCollectionContract {
    protected params: Record<string, string[]>;

    constructor(params: Record<string, string[]> = {}) {
        this.validateParams(params);
        this.params = this.copyLists(params);
    }

    has(key: string): boolean {
        return Object.hasOwn(this.params, key);
    }

    get(key: string): string | undefined {
        return this.getValues(key)[0];
    }

    getValues(key: string): string[] {
        return this.has(key) ? [...(this.params[key] as string[])] : [];
    }

    getAll(): Record<string, string[]> {
        return this.copyLists(this.params);
    }

    getOnly(...keys: string[]): Record<string, string[]> {
        return Object.fromEntries(Object.entries(this.getAll()).filter(([name]) => keys.includes(name)));
    }

    getAllExcept(...keys: string[]): Record<string, string[]> {
        return Object.fromEntries(Object.entries(this.getAll()).filter(([name]) => !keys.includes(name)));
    }

    with(params: Record<string, string[]>): this {
        this.validateParams(params);
        const clone = ObjectFactory.clone(this);
        clone.params = this.copyLists(params);
        return clone;
    }

    withAdded(params: Record<string, string[]>): this {
        this.validateParams(params);
        const clone = ObjectFactory.clone(this);
        const added = Object.entries(params).map(([name, values]) => [name, [...this.getValues(name), ...values]]);
        clone.params = { ...this.params, ...(Object.fromEntries(added) as Record<string, string[]>) };
        return clone;
    }

    protected validateParams(params: Record<string, unknown>): void {
        for (const [name, values] of Object.entries(params)) {
            if (!Array.isArray(values) || values.length === 0 || values.some((value) => typeof value !== 'string')) {
                throw new HttpMessageInvalidParamException(
                    `The values of the param '${name}' must be a list of strings that is not empty`,
                );
            }
        }
    }

    /**
     * Copy each list, so that a caller cannot change the values of a collection.
     */
    protected copyLists(lists: Record<string, string[]>): Record<string, string[]> {
        return Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, [...list]]));
    }
}
