/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Rule } from '../Abstract/Rule.ts';

// `Number()` also reads blank, hexadecimal and `Infinity` text, so this pattern admits only the characters of a decimal.
const DECIMAL_CHARACTERS = /^[ \t\n\r\v\f]*[-+.\d][-+.\de]*[ \t\n\r\v\f]*$/i;

export class IsNumeric extends Rule {
    isValid(): boolean {
        if (typeof this.subject === 'number') {
            return !Number.isNaN(this.subject);
        }

        return (
            typeof this.subject === 'string' &&
            DECIMAL_CHARACTERS.test(this.subject) &&
            !Number.isNaN(Number(this.subject))
        );
    }
}
