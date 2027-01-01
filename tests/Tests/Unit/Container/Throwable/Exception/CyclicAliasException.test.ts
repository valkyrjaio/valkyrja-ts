/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ContainerCyclicAliasException } from '../../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerCyclicAliasException.ts';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ContainerCyclicAliasException', () => {
    it('names itself, so a log tells it from a plain error', () => {
        expect(new ContainerCyclicAliasException('first', 'second').name).toBe('ContainerCyclicAliasException');
    });

    it.for(VectorLoaderFixture.provide('container.throwable.exception.container-cyclic-alias-exception.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { alias, id } = input as { alias: string; id: string };

                return { message: new ContainerCyclicAliasException(alias, id).message };
            });
        },
    );
});
