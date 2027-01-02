/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { access, copyFile, rename, unlink } from 'node:fs/promises';
import {
    createWriteStream,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Stream } from '../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { UploadedFile } from '../../../../../../src/Valkyrja/Http/Message/File/UploadedFile.ts';
import { UploadedFileAlreadyMovedException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileAlreadyMovedException.ts';
import { UploadedFileInvalidDirectoryException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileInvalidDirectoryException.ts';
import { UploadedFileInvalidUploadedFileException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileInvalidUploadedFileException.ts';
import { UploadedFileMoveFailureException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileMoveFailureException.ts';
import { UploadedFileUnableToReadFileException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileUnableToReadFileException.ts';
import { UploadedFileUnableToWriteFileException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileUnableToWriteFileException.ts';
import { UploadError } from '../../../../../../src/Valkyrja/Http/Message/File/Enum/UploadError.ts';
import { UploadedFileUploadErrorException } from '../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileUploadErrorException.ts';
import { InvalidUploadedFileExceptionFixture } from '../../../../Fixtures/Http/Message/File/InvalidUploadedFileExceptionFixture.ts';
import { VectorBytesFixture } from '../../../../Fixtures/Http/Message/Vector/VectorBytesFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { StreamContract } from '../../../../../../src/Valkyrja/Http/Message/Stream/Contract/StreamContract.ts';
import type { VectorStepContract } from '../../../../Fixtures/Vector/Contract/VectorStepContract.ts';

vi.mock('node:fs/promises', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    rename: vi.fn(),
    copyFile: vi.fn(),
    unlink: vi.fn(),
    access: vi.fn(),
    constants: { W_OK: 2 },
}));
// The vector loader and the vector tests need the real file system, so only createWriteStream is mocked.
vi.mock('node:fs', async (importOriginal) => ({ ...(await importOriginal<object>()), createWriteStream: vi.fn() }));

const actualFsPromises = await vi.importActual<{
    access: typeof access;
    copyFile: typeof copyFile;
    rename: typeof rename;
    unlink: typeof unlink;
}>('node:fs/promises');
const actualFs = await vi.importActual<{ createWriteStream: typeof createWriteStream }>('node:fs');

const accessMock = vi.mocked(access);
const renameMock = vi.mocked(rename);
const copyFileMock = vi.mocked(copyFile);
const unlinkMock = vi.mocked(unlink);
const createWriteStreamMock = vi.mocked(createWriteStream);

function fakeWriter(failOnWrite = false): unknown {
    const listeners: Record<string, () => void> = {};

    return {
        on(event: string, cb: () => void): unknown {
            listeners[event] = cb;

            return this;
        },
        end(): void {
            listeners[failOnWrite ? 'error' : 'finish']?.();
        },
    };
}

beforeEach(() => {
    accessMock.mockResolvedValue(undefined);
    renameMock.mockResolvedValue(undefined);
    copyFileMock.mockResolvedValue(undefined);
    unlinkMock.mockResolvedValue(undefined);
    createWriteStreamMock.mockReturnValue(fakeWriter() as never);
});

afterEach(() => {
    vi.clearAllMocks();
});

/**
 * Read a file that the operation should leave in place, or null when the operation left none.
 */
function readVectorFile(path: string): string | { hex: string } | null {
    return statSync(path, { throwIfNoEntry: false })?.isFile() === true
        ? VectorBytesFixture.writeContent(readFileSync(path))
        : null;
}

describe('UploadedFile', () => {
    it('requires a file, stream, or error', () => {
        expect(() => new UploadedFile()).toThrow(UploadedFileInvalidUploadedFileException);
        expect(() => new UploadedFile('/tmp/upload')).not.toThrow();
    });

    it('exposes its metadata', () => {
        const file = new UploadedFile('/tmp/upload', null, null, 42, 'photo.png', 'image/png');

        expect(file.hasSize()).toBe(true);
        expect(file.getSize()).toBe(42);
        expect(file.getError()).toBeNull();
        expect(file.hasClientFilename()).toBe(true);
        expect(file.getClientFilename()).toBe('photo.png');
        expect(file.hasClientMediaType()).toBe(true);
        expect(file.getClientMediaType()).toBe('image/png');
    });

    it('streams the bytes of the file', () => {
        const directory = mkdtempSync(join(tmpdir(), 'valkyrja-upload-'));
        const path = join(directory, 'upload');
        const bytes = Buffer.from([0x89, 0x50, 0xff, 0x00, 0x0a]);

        try {
            writeFileSync(path, bytes);
            const file = new UploadedFile(path);
            const stream = file.getStream();

            expect(file.getStream()).toBe(stream);
            expect(stream.getSize()).toBe(5);
            expect(stream.detach()).toStrictEqual(bytes);
        } finally {
            rmSync(directory, { recursive: true });
        }
    });

    it('throws when the file cannot be read', () => {
        expect(() => new UploadedFile('/missing/upload').getStream()).toThrow(
            new UploadedFileUnableToReadFileException('The uploaded file `/missing/upload` cannot be read'),
        );
    });

    it('gives the cause of a file that cannot be read', () => {
        expect(() => new UploadedFile('/missing/upload').getStream()).toThrow(
            expect.objectContaining({ cause: expect.objectContaining({ code: 'ENOENT' }) as unknown }),
        );
    });

    it('returns a provided stream', () => {
        const provided = new Stream('data');
        expect(new UploadedFile(null, provided).getStream()).toBe(provided);
    });

    it('throws the upload error when one is present', () => {
        const error = new Error('upload failed');

        expect(() => new UploadedFile(null, null, error).getStream()).toThrow('upload failed');
    });

    it('throws when neither a file nor a stream is available to build a stream', () => {
        expect(() => new InvalidUploadedFileExceptionFixture().getStream()).toThrow(
            UploadedFileInvalidUploadedFileException,
        );
    });

    it('throws when moving via the filesystem without a file path', async () => {
        await expect(new InvalidUploadedFileExceptionFixture().callMoveViaFs('/tmp/target/file.png')).rejects.toThrow(
            UploadedFileInvalidUploadedFileException,
        );
    });

    it('moves a file via the filesystem', async () => {
        const file = new UploadedFile('/tmp/upload');

        await file.moveTo('/tmp/target/file.png');

        expect(renameMock).toHaveBeenCalledWith('/tmp/upload', '/tmp/target/file.png');
    });

    it('does not move a file that has an upload error', async () => {
        const error = new Error('upload failed');
        const file = new UploadedFile('/tmp/upload', null, error);

        await expect(file.moveTo('/tmp/target/file.png')).rejects.toBe(error);
        expect(renameMock).not.toHaveBeenCalled();
    });

    it('falls back to copy + unlink when rename fails', async () => {
        renameMock.mockRejectedValueOnce(new Error('cross-device'));
        const file = new UploadedFile('/tmp/upload');

        await file.moveTo('/tmp/target/file.png');

        expect(copyFileMock).toHaveBeenCalledTimes(1);
        expect(unlinkMock).toHaveBeenCalledTimes(1);
    });

    it('throws when both rename and copy fail', async () => {
        renameMock.mockRejectedValueOnce(new Error('x'));
        copyFileMock.mockRejectedValueOnce(new Error('y'));
        const file = new UploadedFile('/tmp/upload');

        await expect(file.moveTo('/tmp/target/file.png')).rejects.toThrow(UploadedFileMoveFailureException);
    });

    it('moves a stream-backed file by writing it out', async () => {
        const file = new UploadedFile(null, new Stream('hello world'));

        await file.moveTo('/tmp/target/file.txt');

        expect(createWriteStreamMock).toHaveBeenCalledWith('/tmp/target/file.txt');
    });

    it('writes out the stream of a file with an empty path', async () => {
        const file = new UploadedFile('', new Stream('hello world'));

        await file.moveTo('/tmp/target/file.txt');

        expect(createWriteStreamMock).toHaveBeenCalledWith('/tmp/target/file.txt');
        expect(renameMock).not.toHaveBeenCalled();
    });

    it.each([
        ['bytes that are not text', Buffer.from([0x89, 0x50, 0xff, 0x00, 0x0a])],
        ['long text with wide characters', Buffer.from(`a${'é'.repeat(3000)}`)],
    ])('writes the same bytes that the stream holds: %s', async (_case, bytes) => {
        const end = vi.fn();
        const writer = fakeWriter() as { end: () => void };
        const finish = writer.end.bind(writer);
        writer.end = end.mockImplementation(finish);
        createWriteStreamMock.mockReturnValue(writer as never);

        await new UploadedFile(null, new Stream(bytes)).moveTo('/tmp/target/file.png');

        expect(end).toHaveBeenCalledExactlyOnceWith(bytes);
    });

    it('throws when the stream gives no content', async () => {
        const stream = new Stream('data');
        vi.spyOn(stream, 'detach').mockReturnValue(null);

        await expect(new UploadedFile(null, stream).moveTo('/tmp/target/file.txt')).rejects.toThrow(
            UploadedFileUnableToReadFileException,
        );
    });

    it('keeps the stream for a retry when a write fails', async () => {
        createWriteStreamMock.mockReturnValueOnce(fakeWriter(true) as never);
        const file = new UploadedFile(null, new Stream('hello world'));

        await expect(file.moveTo('/tmp/target/file.txt')).rejects.toThrow(UploadedFileUnableToWriteFileException);

        expect(file.getStream().toString()).toBe('hello world');
    });

    it('rejects when the write stream errors', async () => {
        createWriteStreamMock.mockReturnValue(fakeWriter(true) as never);
        const file = new UploadedFile(null, new Stream('hello world'));

        await expect(file.moveTo('/tmp/target/file.txt')).rejects.toThrow(UploadedFileUnableToWriteFileException);
    });

    it('throws when the target directory is not writable', async () => {
        accessMock.mockRejectedValueOnce(new Error('no access'));
        const file = new UploadedFile('/tmp/upload');

        await expect(file.moveTo('/tmp/target/file.png')).rejects.toThrow(
            new UploadedFileInvalidDirectoryException(
                'The target directory `/tmp/target` does not exist or is not writable',
            ),
        );
    });

    it('cannot be moved or read twice', async () => {
        const file = new UploadedFile('/tmp/upload');
        await file.moveTo('/tmp/target/file.png');

        await expect(file.moveTo('/tmp/target/again.png')).rejects.toThrow(UploadedFileAlreadyMovedException);
        expect(() => file.getStream()).toThrow(UploadedFileAlreadyMovedException);
    });
});

interface VectorUploadedFileInput {
    file?: string;
    stream?: unknown;
    error?: string;
    size?: number;
    fileName?: string;
    mediaType?: string;
    position?: number;
    directories?: string[];
    steps?: VectorStepContract[];
}

/**
 * Build the default stream that backs a vector uploaded file, with the content the input names.
 */
function createVectorStream(input: VectorUploadedFileInput): Stream | null {
    if (input.stream === undefined) {
        return null;
    }

    const stream = new Stream();
    const content = VectorBytesFixture.read(input.stream);

    if (content instanceof Uint8Array) {
        stream.writeBytes(content);
    } else {
        stream.write(content as string);
    }

    stream.rewind();

    return stream;
}

/**
 * Build the uploaded file that a vector input names.
 *
 * The TS constructor takes the throwable of an upload error, not an UploadError case, and takes null for OK.
 */
function createVectorUploadedFile(input: VectorUploadedFileInput, stream: Stream | null): UploadedFile {
    let error: Error | null | undefined = undefined;

    if (input.error !== undefined) {
        const uploadError = VectorAssertFixture.getNamedValue(UploadError, input.error);

        error = uploadError === UploadError.OK ? null : new UploadedFileUploadErrorException(uploadError);
    }

    // An omitted argument passes undefined, so it takes the constructor's own default.
    return new UploadedFile(input.file, stream ?? undefined, error, input.size, input.fileName, input.mediaType);
}

/**
 * Make each moveTo target of a vector relative to the given directory.
 */
function resolveVectorTargets(steps: VectorStepContract[], directory: string): VectorStepContract[] {
    return steps.map((step): VectorStepContract =>
        step.call === 'moveTo' ? { call: step.call, args: [join(directory, step.args?.[0] as string)] } : step,
    );
}

/**
 * Run a closure with a new temporary directory, and remove the directory afterward.
 */
async function runInVectorDirectory<T>(run: (directory: string) => Promise<T>): Promise<T> {
    const directory = mkdtempSync(join(tmpdir(), 'valkyrja-vector-'));

    try {
        return await run(directory);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
}

describe('UploadedFile vectors', () => {
    beforeEach(() => {
        accessMock.mockImplementation(actualFsPromises.access);
        renameMock.mockImplementation(actualFsPromises.rename);
        copyFileMock.mockImplementation(actualFsPromises.copyFile);
        unlinkMock.mockImplementation(actualFsPromises.unlink);
        createWriteStreamMock.mockImplementation(actualFs.createWriteStream);
    });

    it.for(VectorLoaderFixture.provide('http.message.file.uploaded-file.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vectorInput = input as VectorUploadedFileInput;
                const file = createVectorUploadedFile(vectorInput, createVectorStream(vectorInput));

                return {
                    size: file.getSize(),
                    hasSize: file.hasSize(),
                    clientFilename: file.getClientFilename(),
                    hasClientFilename: file.hasClientFilename(),
                    clientMediaType: file.getClientMediaType(),
                    hasClientMediaType: file.hasClientMediaType(),
                    failed: file.getError() !== null,
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.uploaded-file.get-stream'))(
        'get-stream: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runInVectorDirectory(async (directory) => {
                    const vectorInput = input as VectorUploadedFileInput;
                    const file = createVectorUploadedFile(vectorInput, createVectorStream(vectorInput));
                    const steps = resolveVectorTargets(vectorInput.steps ?? [], directory);
                    const results = await VectorAssertFixture.runVectorStepsAsync(file, steps);

                    // A case whose last step is getStream already holds the stream, so the operation runs once.
                    const stream = (
                        steps.at(-1)?.call === 'getStream' ? results.at(-1) : file.getStream()
                    ) as StreamContract;

                    return {
                        content: stream.toString(),
                        sourceAfter: vectorInput.file === undefined ? null : readVectorFile(vectorInput.file),
                    };
                }),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.uploaded-file.move-to'))(
        'move-to: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                runInVectorDirectory(async (directory) => {
                    const vectorInput = input as VectorUploadedFileInput;

                    for (const subdirectory of vectorInput.directories ?? []) {
                        mkdirSync(join(directory, subdirectory));
                    }

                    const stream = createVectorStream(vectorInput);
                    const file = createVectorUploadedFile(vectorInput, stream);
                    const steps = resolveVectorTargets(vectorInput.steps ?? [], directory);

                    if (vectorInput.position !== undefined) {
                        stream?.seek(vectorInput.position);
                    }

                    await VectorAssertFixture.runVectorStepsAsync(file, steps);

                    return {
                        target: readVectorFile(String(steps.at(-1)?.args?.[0])),
                        sourceExists: vectorInput.file === undefined ? null : existsSync(vectorInput.file),
                        streamReadable: stream?.isReadable() ?? null,
                    };
                }),
            );
        },
    );
});
