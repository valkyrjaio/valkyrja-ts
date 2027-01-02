/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ResponseStruct } from '../../../../../../src/Valkyrja/Http/Struct/Response/Abstract/ResponseStruct.ts';

/**
 * A response struct for the routes that the vectors describe.
 */
export class ResponseStructFixture extends ResponseStruct {
    readonly name = 'first';
    readonly value = null;
}
