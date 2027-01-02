/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { HttpStructThrowable } from '../Contract/HttpStructThrowable.ts';
import { HttpResponseException } from '../../../Message/Throwable/Exception/HttpResponseException.ts';
import { StatusCode } from '../../../Message/Enum/StatusCode.ts';

export class HttpStructRepeatedFieldException extends HttpResponseException implements HttpStructThrowable {
    constructor(name: string) {
        super(StatusCode.BAD_REQUEST, `The field ${name} takes one value.`);
    }
}
