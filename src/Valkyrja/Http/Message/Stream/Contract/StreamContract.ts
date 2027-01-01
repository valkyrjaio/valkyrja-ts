/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface StreamContract {
    toString(): string;
    close(): void;
    detach(): Buffer | null;
    getSize(): number;
    tell(): number;
    eof(): boolean;
    isSeekable(): boolean;
    seek(offset: number, whence?: number): void;
    rewind(): void;
    isWritable(): boolean;
    write(string: string): number;

    /**
     * Write a copy of the bytes to the place where `write` writes, move the position to their end,
     * and get the number of bytes written.
     */
    writeBytes(bytes: Uint8Array): number;

    isReadable(): boolean;
    read(length: number): string;
    getContents(): string;

    /**
     * Get a copy of the bytes from the position to the end, and move the position to the end.
     */
    getBytes(): Uint8Array;

    getMetadata(): Record<string, unknown>;
    getMetadataItem(key: string): unknown;
}
