/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ServerRequestContract } from '../../../Message/Request/Contract/ServerRequestContract.ts';
import type { RequestStructContract } from '../Contract/RequestStructContract.ts';
import { HttpStructRepeatedFieldException } from '../../Throwable/Exception/HttpStructRepeatedFieldException.ts';

export abstract class RequestStruct implements RequestStructContract {
    abstract readonly name: string;
    abstract readonly value: unknown;

    constructor(protected readonly fields: string[]) {}

    getDataFromRequest(request: ServerRequestContract): Record<string, unknown> {
        return this.getOnlyParamsFromRequest(request, ...this.fields);
    }

    determineIfRequestContainsExtraData(request: ServerRequestContract): boolean {
        return Object.keys(this.getExceptParamsFromRequest(request, ...this.fields)).length > 0;
    }

    /**
     * Get the name of each field that holds a list.
     */
    protected getListFields(): string[] {
        return [];
    }

    /**
     * Validate that a field that takes one value has no more than one.
     */
    protected validateOneValue(name: string, values: string[]): void {
        if (values.length > 1) {
            throw new HttpStructRepeatedFieldException(name);
        }
    }

    /**
     * Get the data of each field from the values of its name.
     */
    protected getDataFromValues(params: Record<string, string[]>): Record<string, unknown> {
        const listFields = this.getListFields();

        return Object.fromEntries(
            Object.entries(params).map(([name, values]): [string, unknown] => {
                if (listFields.includes(name)) {
                    return [name, values];
                }

                this.validateOneValue(name, values);

                return [name, values[0]];
            }),
        );
    }

    protected abstract getOnlyParamsFromRequest(
        request: ServerRequestContract,
        ...keys: string[]
    ): Record<string, unknown>;

    protected abstract getExceptParamsFromRequest(
        request: ServerRequestContract,
        ...keys: string[]
    ): Record<string, unknown>;
}
