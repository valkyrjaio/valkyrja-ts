/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ResponseStruct } from '../../../../../../src/Valkyrja/Http/Struct/Response/Abstract/ResponseStruct.ts';

/**
 * A response struct with the fields that a vector gives.
 */
export class ResponseStructFixture extends ResponseStruct {
    readonly name = 'vector';
    readonly value = null;
}
