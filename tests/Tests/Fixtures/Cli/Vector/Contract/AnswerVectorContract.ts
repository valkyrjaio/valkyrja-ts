/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The answer of a Cli vector.
 */
export interface AnswerVectorContract {
    defaultResponse: string;
    allowedResponses?: string[];
    userResponse?: string;
    text?: string;
    validationAccepts?: boolean;
}
