/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
import type { OptionVectorContract } from './OptionVectorContract.ts';
import type { ParameterVectorContract } from './ParameterVectorContract.ts';

/**
 * An option that a route of a Cli vector declares, where a text stands for the value of an option.
 */
export interface OptionParameterVectorContract extends ParameterVectorContract {
    defaultValue?: string;
    shortNames?: string[];
    validValues?: string[];
    options?: (string | OptionVectorContract)[];
}
