/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { VectorStepContract } from '../../../Vector/Contract/VectorStepContract.ts';

export interface ContainerVectorStepContract extends VectorStepContract {
    /**
     * The name of the container that the step runs on.
     */
    readonly on?: string;

    /**
     * Whether the step gives the name of the throwable it threw, and the sequence continues.
     */
    readonly catches?: boolean;
}
