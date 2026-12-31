/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * A failure of the port that never satisfies a case that expects the operation to fail.
 */
export class VectorOperationExceptionFixture extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);

        this.name = 'VectorOperationExceptionFixture';
    }
}
