/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * A failure of the vector test itself, which never satisfies a case that expects the operation to fail.
 */
export class VectorConsumerExceptionFixture extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);

        this.name = 'VectorConsumerExceptionFixture';
    }
}
