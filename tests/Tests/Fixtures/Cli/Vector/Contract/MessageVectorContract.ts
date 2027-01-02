/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { FormatVectorContract } from './FormatVectorContract.ts';

/**
 * A message of a Cli vector, as an object with its text and its formats, if it has any.
 */
export interface MessageVectorContract {
    text: string;
    formats?: FormatVectorContract[];
}
