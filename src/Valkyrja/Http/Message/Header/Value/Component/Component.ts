/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ComponentContract } from './Contract/ComponentContract.ts';
import { HeaderFactory } from '../../Factory/HeaderFactory.ts';
import { ObjectFactory } from '../../../../../Type/Object/Factory/ObjectFactory.ts';

export class Component implements ComponentContract {
    constructor(
        protected token: string,
        protected text: string = '',
    ) {
        this.token = this.filterPart(token);
        this.text = this.filterPart(text);
    }

    static fromValue(value: string): Component {
        const deliminator = '=';
        const index = value.indexOf(deliminator);
        if (index !== -1) {
            return new Component(value.slice(0, index).trim(), value.slice(index + 1).trim());
        }
        return new Component(value.trim());
    }

    getToken(): string {
        return this.token;
    }

    withToken(token: string): this {
        const clone = ObjectFactory.clone(this);
        clone.token = this.filterPart(token);
        return clone;
    }

    getText(): string {
        return this.text;
    }

    withText(text: string): this {
        const clone = ObjectFactory.clone(this);
        clone.text = this.filterPart(text);
        return clone;
    }

    toString(): string {
        return this.token !== '' && this.text !== '' ? `${this.token}=${this.text}` : this.token;
    }

    /**
     * Filter a part of the component.
     */
    protected filterPart(part: string): string {
        const filtered = HeaderFactory.filterValue(part);

        HeaderFactory.assertValidValue(filtered);

        return filtered.trim();
    }
}
