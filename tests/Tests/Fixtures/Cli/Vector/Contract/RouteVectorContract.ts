/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import type { ArgumentParameterVectorContract } from './ArgumentParameterVectorContract.ts';
import type { OptionParameterVectorContract } from './OptionParameterVectorContract.ts';

/**
 * A route of a Cli vector.
 */
export interface RouteVectorContract {
    name: string;
    description?: string;
    arguments?: ArgumentParameterVectorContract[];
    options?: OptionParameterVectorContract[];
}
