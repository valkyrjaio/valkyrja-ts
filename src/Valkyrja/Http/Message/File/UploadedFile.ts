/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { rename, copyFile, unlink, access, constants } from 'node:fs/promises';
import { createWriteStream, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { UploadedFileContract } from './Contract/UploadedFileContract.ts';
import type { StreamContract } from '../Stream/Contract/StreamContract.ts';
import { Stream } from '../Stream/Stream.ts';
import { UploadedFileAlreadyMovedException } from './Throwable/Exception/UploadedFileAlreadyMovedException.ts';
import { UploadedFileInvalidDirectoryException } from './Throwable/Exception/UploadedFileInvalidDirectoryException.ts';
import { UploadedFileInvalidUploadedFileException } from './Throwable/Exception/UploadedFileInvalidUploadedFileException.ts';
import { UploadedFileMoveFailureException } from './Throwable/Exception/UploadedFileMoveFailureException.ts';
import { UploadedFileUnableToReadFileException } from './Throwable/Exception/UploadedFileUnableToReadFileException.ts';
import { UploadedFileUnableToWriteFileException } from './Throwable/Exception/UploadedFileUnableToWriteFileException.ts';

export class UploadedFile implements UploadedFileContract {
    protected hasBeenMoved: boolean = false;

    constructor(
        protected file: string | null = null,
        protected stream: StreamContract | null = null,
        protected uploadError: Error | null = null,
        protected size: number = 0,
        protected fileName: string = '',
        protected mediaType: string = '',
    ) {
        if (uploadError === null && file === null && stream === null) {
            throw new UploadedFileInvalidUploadedFileException('One of file or stream are required');
        }
    }

    getStream(): StreamContract {
        this.validateNoUploadError();
        this.validateHasNotBeenMoved('Cannot retrieve stream after it has already been moved');

        if (this.stream !== null) {
            return this.stream;
        }

        if (this.file === null) {
            throw new UploadedFileInvalidUploadedFileException('One of file or stream are required');
        }

        this.stream = new Stream(this.readFile(this.file));
        return this.stream;
    }

    async moveTo(targetPath: string): Promise<void> {
        this.validateNoUploadError();
        this.validateHasNotBeenMoved();

        const targetDir = dirname(targetPath);
        await this.validateTargetDirectory(targetDir);

        if (this.file === null || this.file === '') {
            await this.moveViaStream(targetPath);
        } else {
            await this.moveViaFs(targetPath);
        }

        this.hasBeenMoved = true;
    }

    hasSize(): boolean {
        return this.size !== 0;
    }

    getSize(): number {
        return this.size;
    }

    getError(): Error | null {
        return this.uploadError;
    }

    hasClientFilename(): boolean {
        return this.fileName !== '';
    }

    getClientFilename(): string {
        return this.fileName;
    }

    hasClientMediaType(): boolean {
        return this.mediaType !== '';
    }

    getClientMediaType(): string {
        return this.mediaType;
    }

    protected readFile(file: string): Buffer {
        try {
            return readFileSync(file);
        } catch (error) {
            throw new UploadedFileUnableToReadFileException(`The uploaded file \`${file}\` cannot be read`, {
                cause: error,
            });
        }
    }

    protected validateNoUploadError(): void {
        if (this.uploadError !== null) {
            throw this.uploadError;
        }
    }

    protected validateHasNotBeenMoved(message?: string): void {
        if (this.hasBeenMoved) {
            throw new UploadedFileAlreadyMovedException(message ?? 'Cannot move file after it has already been moved');
        }
    }

    protected async validateTargetDirectory(dir: string): Promise<void> {
        try {
            await access(dir, constants.W_OK);
        } catch {
            throw new UploadedFileInvalidDirectoryException(
                `The target directory \`${dir}\` does not exist or is not writable`,
            );
        }
    }

    protected async moveViaStream(targetPath: string): Promise<void> {
        const stream = this.getStream();
        stream.rewind();

        // A read returns text, so only the detached buffer holds the bytes; the new stream is for a retry
        const contents = stream.detach();

        if (contents === null) {
            throw new UploadedFileUnableToReadFileException('The stream of the uploaded file has no content to read');
        }

        this.stream = new Stream(contents);

        await new Promise<void>((resolve, reject) => {
            const writer = createWriteStream(targetPath);
            writer.on('error', () => {
                reject(new UploadedFileUnableToWriteFileException('Unable to write to designated path'));
            });
            writer.on('finish', resolve);
            writer.end(contents);
        });

        this.stream.close();
    }

    protected async moveViaFs(targetPath: string): Promise<void> {
        if (this.file === null) {
            throw new UploadedFileInvalidUploadedFileException('No file path available');
        }
        try {
            await rename(this.file, targetPath);
        } catch {
            try {
                await copyFile(this.file, targetPath);
                await unlink(this.file);
            } catch {
                throw new UploadedFileMoveFailureException('Error occurred while moving uploaded file');
            }
        }
    }
}
