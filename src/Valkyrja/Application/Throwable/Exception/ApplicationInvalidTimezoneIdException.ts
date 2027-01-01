/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationInvalidArgumentException } from './Abstract/ApplicationInvalidArgumentException.ts';

export class ApplicationInvalidTimezoneIdException extends ApplicationInvalidArgumentException {
    constructor(timezone: string, options?: ErrorOptions) {
        super(`Timezone id \`${timezone}\` does not exist.`, options);
        this.name = 'ApplicationInvalidTimezoneIdException';
    }
}
