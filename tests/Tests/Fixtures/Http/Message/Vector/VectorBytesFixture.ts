/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { isUtf8 } from 'node:buffer';

/**
 * Reads and writes the bytes of a vector, which a case writes as a map whose only key is `hex`.
 */
export class VectorBytesFixture {
    /**
     * Get the bytes that a vector value names, or the value itself when it names none.
     */
    static read(value: unknown): unknown {
        return VectorBytesFixture.isHex(value) ? Buffer.from(value.hex, 'hex') : value;
    }

    /**
     * Write bytes as a vector does.
     */
    static write(bytes: Uint8Array): { hex: string } {
        return { hex: Buffer.from(bytes).toString('hex') };
    }

    /**
     * Write the content of a file as a vector does: plain text, or bytes when the content is not text.
     */
    static writeContent(bytes: Uint8Array): string | { hex: string } {
        return isUtf8(bytes) ? Buffer.from(bytes).toString('utf8') : VectorBytesFixture.write(bytes);
    }

    /**
     * Determine whether a vector value names bytes.
     */
    private static isHex(value: unknown): value is { hex: string } {
        return (
            typeof value === 'object' &&
            value !== null &&
            Object.keys(value).length === 1 &&
            'hex' in value &&
            typeof value.hex === 'string'
        );
    }
}
