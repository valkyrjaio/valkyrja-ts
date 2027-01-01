/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpApplicationServiceId } from '../../../../../../src/Valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';

describe('HttpApplicationServiceId', () => {
    it('exposes the Http application service ids', () => {
        expect(HttpApplicationServiceId.ApplicationContract).toBe(
            'Valkyrja.Http.Application.Kernel.ApplicationContract',
        );
        expect(HttpApplicationServiceId.HttpConfigContract).toBe('Valkyrja.Http.Application.Data.HttpConfigContract');
    });
});
