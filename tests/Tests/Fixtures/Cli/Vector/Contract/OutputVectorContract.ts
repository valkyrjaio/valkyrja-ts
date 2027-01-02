/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { MessageVectorContract } from './MessageVectorContract.ts';

/**
 * The output of a Cli vector.
 */
export interface OutputVectorContract {
    isInteractive?: boolean;
    isQuiet?: boolean;
    isSilent?: boolean;
    exitCode?: string | number;
    messages?: (string | MessageVectorContract)[];
    times?: number;
}
