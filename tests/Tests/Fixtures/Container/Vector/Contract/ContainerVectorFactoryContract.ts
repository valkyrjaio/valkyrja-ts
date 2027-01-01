/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ContainerVectorStepContract } from './ContainerVectorStepContract.ts';

export interface ContainerVectorFactoryContract {
    /**
     * The label of the new object that each call builds.
     */
    readonly builds?: string;

    /**
     * The label of the case object that each call returns.
     */
    readonly returns?: string;

    /**
     * Whether each call returns the empty value of the language.
     */
    readonly returnsNothing?: boolean;

    /**
     * The steps that each call runs first, on the container that it receives.
     */
    readonly runs?: ContainerVectorStepContract[];
}
