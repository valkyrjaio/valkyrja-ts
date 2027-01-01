/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ContainerCyclicAliasException } from '../../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerCyclicAliasException.ts';

describe('ContainerCyclicAliasException', () => {
    it('names itself, so a log tells it from a plain error', () => {
        expect(new ContainerCyclicAliasException('first', 'second').name).toBe('ContainerCyclicAliasException');
    });
});
