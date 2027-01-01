/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ComponentContract } from './Component/Contract/ComponentContract.ts';
import type { ValueContract } from './Contract/ValueContract.ts';
import { HeaderFactory } from '../Factory/HeaderFactory.ts';
import { ObjectFactory } from '../../../../Type/Object/Factory/ObjectFactory.ts';

export class Value implements ValueContract {
    protected components: Array<ComponentContract | string>;

    constructor(...components: Array<ComponentContract | string>) {
        this.components = this.filterComponents(...components);
    }

    static fromValue(value: string): Value {
        const deliminator = ';';
        const parts = value.includes(deliminator) ? value.split(deliminator) : [value];
        return new Value(...parts.map((p) => p.trim()));
    }

    getComponents(): Array<ComponentContract | string> {
        return this.components;
    }

    withComponents(...components: Array<ComponentContract | string>): this {
        const clone = ObjectFactory.clone(this);
        clone.components = this.filterComponents(...components);
        return clone;
    }

    withAddedComponents(...components: Array<ComponentContract | string>): this {
        const clone = this.withComponents(...components);
        clone.components = [...this.components, ...clone.components];
        return clone;
    }

    toString(): string {
        return this.components
            .map((c) => (typeof c === 'string' ? c : c.toString()).trim())
            .filter((s) => s !== '')
            .join('; ');
    }

    protected filterComponents(...components: Array<ComponentContract | string>): Array<ComponentContract | string> {
        return components
            .map((c) => {
                if (typeof c === 'string') {
                    c = HeaderFactory.filterValue(c);
                    HeaderFactory.assertValidValue(c);
                }
                return c;
            })
            .filter((c) => c.toString() !== '');
    }
}
