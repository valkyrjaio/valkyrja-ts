/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { UploadedFileContract } from '../../File/Contract/UploadedFileContract.ts';

export class ParsedRequestBody {
    constructor(
        readonly parsedBody: Record<string, string[]> = {},
        readonly files: Record<string, UploadedFileContract[]> = {},
    ) {}
}
