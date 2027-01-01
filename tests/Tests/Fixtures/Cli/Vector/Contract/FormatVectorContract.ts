/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * A format of a Cli vector, which gives one color, one style, or the two codes.
 */
export interface FormatVectorContract {
    textColor?: string;
    backgroundColor?: string;
    style?: string;
    setCode?: string;
    unsetCode?: string;
}
