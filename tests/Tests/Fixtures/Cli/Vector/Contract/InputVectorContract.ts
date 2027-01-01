/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { OptionVectorContract } from './OptionVectorContract.ts';

/**
 * The input of a Cli vector.
 */
export interface InputVectorContract {
    caller?: string;
    commandName?: string;
    arguments?: string[];
    options?: OptionVectorContract[];
}
