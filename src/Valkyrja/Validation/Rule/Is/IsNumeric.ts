/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Rule } from '../Abstract/Rule.ts';

// `Number()` reads empty text as 0 and reads hexadecimal text, so a pattern decides what is decimal.
const DECIMAL = /^[ \t\n\r\v\f]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[ \t\n\r\v\f]*$/;

export class IsNumeric extends Rule {
    isValid(): boolean {
        if (typeof this.subject === 'number') {
            return !Number.isNaN(this.subject);
        }

        return typeof this.subject === 'string' && DECIMAL.test(this.subject);
    }
}
