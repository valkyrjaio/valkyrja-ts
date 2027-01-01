/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { QueryRequestStruct } from '../../../../../../src/Valkyrja/Http/Struct/Request/Abstract/QueryRequestStruct.ts';

/**
 * A request struct for the routes that the vectors describe.
 */
export class QueryRequestStructFixture extends QueryRequestStruct {
    readonly name = 'first';
    readonly value = null;
}
