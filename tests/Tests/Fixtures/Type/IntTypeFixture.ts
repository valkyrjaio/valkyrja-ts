/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ObjectFactory } from '../../../../src/Valkyrja/Type/Object/Factory/ObjectFactory.ts';

import type { ContainerContract } from '../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { TypeContract } from '../../../../src/Valkyrja/Type/Contract/TypeContract.ts';

/**
 * An integer type, which the vectors name `int` and an application binds itself.
 */
export class IntTypeFixture implements TypeContract {
    static readonly ID = 'int';

    constructor(protected value: number) {}

    static make(_container: ContainerContract, args: unknown[] = []): IntTypeFixture {
        return new IntTypeFixture(Number(args[0]));
    }

    asValue(): number {
        return this.value;
    }

    asFlatValue(): number {
        return this.value;
    }

    modify(closure: (value: unknown) => unknown): this {
        const clone = ObjectFactory.clone(this);
        clone.value = Number(closure(this.value));

        return clone;
    }
}
