/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
/**
 * The fields that an argument and an option of a Cli vector share.
 */
export interface ParameterVectorContract {
    name?: string;
    description?: string;
    mode?: string;
    valueMode?: string;
}
