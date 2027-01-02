/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ConfigVectorInputContract } from './ConfigVectorInputContract.ts';

/**
 * One call of an entry point, as the shared cases spell it.
 */
export interface BootVectorInputContract {
    config: string;
    args?: ConfigVectorInputContract;
    callbacks?: string[];
    processTimezone?: string;
}
