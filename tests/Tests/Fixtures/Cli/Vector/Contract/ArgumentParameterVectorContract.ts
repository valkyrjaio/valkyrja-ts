/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import type { ParameterVectorContract } from './ParameterVectorContract.ts';

/**
 * An argument that a route of a Cli vector declares.
 */
export interface ArgumentParameterVectorContract extends ParameterVectorContract {
    arguments?: string[];
}
