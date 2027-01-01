/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { StreamContract } from './Contract/StreamContract.ts';
import { Mode, modeIsAppend, modeIsReadable, modeIsWritable } from './Enum/Mode.ts';
import { StreamFactory } from './Factory/StreamFactory.ts';
import { HttpStreamInvalidLengthException } from './Throwable/Exception/HttpStreamInvalidLengthException.ts';

export class Stream implements StreamContract {
    protected buffer: Buffer;
    protected position: number = 0;
    protected closed: boolean = false;

    constructor(
        protected content: Buffer | string = '',
        protected mode: Mode = Mode.WRITE_READ,
    ) {
        this.buffer = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
        if (modeIsWritable(this.mode) && !modeIsReadable(this.mode)) {
            this.position = this.buffer.length;
        }
    }

    toString(): string {
        return StreamFactory.toString(this);
    }

    close(): void {
        this.closed = true;
        this.buffer = Buffer.alloc(0);
        this.position = 0;
    }

    detach(): Buffer | null {
        if (this.closed) {
            return null;
        }
        const buf = this.buffer;
        this.closed = true;
        this.buffer = Buffer.alloc(0);
        this.position = 0;
        return buf;
    }

    getSize(): number {
        return this.buffer.length;
    }

    tell(): number {
        if (this.closed) {
            StreamFactory.verifyTellResult(false);
        }
        return this.position;
    }

    eof(): boolean {
        return this.closed || this.position >= this.buffer.length;
    }

    isSeekable(): boolean {
        return !this.closed;
    }

    seek(offset: number, whence: number = 0): void {
        StreamFactory.verifySeekable(this);
        const start = [0, this.position, this.buffer.length][whence] ?? Number.NaN;
        const position = start + offset;
        StreamFactory.verifySeekResult(position >= 0 ? 0 : -1);
        this.position = position;
    }

    rewind(): void {
        this.seek(0);
    }

    isWritable(): boolean {
        return !this.closed && modeIsWritable(this.mode);
    }

    write(string: string): number {
        return this.writeBytes(Buffer.from(string, 'utf8'));
    }

    writeBytes(bytes: Uint8Array): number {
        StreamFactory.verifyWritable(this);
        if (modeIsAppend(this.mode)) {
            this.position = this.buffer.length;
        }
        const before = this.buffer.subarray(0, this.position);
        const gap = Buffer.alloc(this.position - before.length);
        const after = this.buffer.subarray(this.position + bytes.length);
        this.buffer = Buffer.concat([before, gap, bytes, after]);
        this.position += bytes.length;
        return bytes.length;
    }

    isReadable(): boolean {
        return !this.closed && modeIsReadable(this.mode);
    }

    read(length: number): string {
        if (length < 0) {
            throw new HttpStreamInvalidLengthException(
                `Invalid length of ${String(length)} provided. Length must be greater than 0`,
            );
        }
        StreamFactory.verifyReadable(this);
        const chunk = this.buffer.subarray(this.position, this.position + length);
        this.position += chunk.length;
        return chunk.toString('utf8');
    }

    getContents(): string {
        const bytes = this.getBytes();

        return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('utf8');
    }

    getBytes(): Uint8Array {
        StreamFactory.verifyReadable(this);
        const bytes = new Uint8Array(this.buffer.subarray(this.position));
        this.position += bytes.length;
        return bytes;
    }

    getMetadata(): Record<string, unknown> {
        if (this.closed) {
            return {};
        }
        return {
            seekable: this.isSeekable(),
            mode: this.mode,
        };
    }

    getMetadataItem(key: string): unknown {
        return this.getMetadata()[key] ?? null;
    }
}
