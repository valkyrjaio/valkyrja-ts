/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The settings that a vector gives a config, as the shared cases spell them.
 */
export interface ConfigVectorInputContract {
    tree?: string;
    namespace?: string;
    dir?: string;
    version?: string;
    environment?: string;
    debugMode?: boolean;
    timezone?: string;
    key?: string;
    dataPath?: string;
    dataNamespace?: string;
    providers?: string[];
    callbacks?: number;
}
