/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ContainerVectorFactoryContract } from './ContainerVectorFactoryContract.ts';
import type { ContainerVectorStepContract } from './ContainerVectorStepContract.ts';

export interface ContainerVectorDataContract {
    /**
     * The id that each alias names.
     */
    readonly aliases?: Record<string, string>;

    /**
     * The steps of the publisher of each id.
     */
    readonly callbacks?: Record<string, ContainerVectorStepContract[]>;

    /**
     * The factory of each service.
     */
    readonly services?: Record<string, ContainerVectorFactoryContract>;

    /**
     * The id of each singleton.
     */
    readonly singletons?: string[];
}
