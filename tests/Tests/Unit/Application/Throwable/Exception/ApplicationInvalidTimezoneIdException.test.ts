/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationInvalidTimezoneIdException } from '../../../../../../src/Valkyrja/Application/Throwable/Exception/ApplicationInvalidTimezoneIdException.ts';

describe('ApplicationInvalidTimezoneIdException', () => {
    it('names itself, so a log tells it from a plain error', () => {
        expect(new ApplicationInvalidTimezoneIdException('Not/AZone').name).toBe(
            'ApplicationInvalidTimezoneIdException',
        );
    });
});
