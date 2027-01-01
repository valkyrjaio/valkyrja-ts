/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { UploadedFileCollection } from '../../../../../../../src/Valkyrja/Http/Message/File/Collection/UploadedFileCollection.ts';
import { UploadedFile } from '../../../../../../../src/Valkyrja/Http/Message/File/UploadedFile.ts';
import { UploadedFileInvalidKeyException } from '../../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileInvalidKeyException.ts';
import { UploadedFileInvalidParamException } from '../../../../../../../src/Valkyrja/Http/Message/File/Throwable/Exception/UploadedFileInvalidParamException.ts';
import { Stream } from '../../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { UploadedFileContract } from '../../../../../../../src/Valkyrja/Http/Message/File/Contract/UploadedFileContract.ts';

type VectorFiles = Record<string, ({ fileName: string } | null)[]>;

interface VectorCollectionInput {
    files: VectorFiles;
    args: unknown[];
}

/**
 * Build the files that a vector input names.
 */
function createVectorFiles(files: VectorFiles): Record<string, UploadedFileContract[]> {
    return Object.fromEntries(
        Object.entries(files).map(([name, list]) => [
            name,
            list.map((file) =>
                file === null ? null : new UploadedFile(null, new Stream(), null, 0, file.fileName),
            ) as UploadedFileContract[],
        ]),
    );
}

/**
 * Project the files of a collection to a list of name and client file names.
 */
function projectVectorFiles(files: Record<string, UploadedFileContract[]>): [string, string[]][] {
    return Object.entries(files).map(([name, list]): [string, string[]] => [name, projectNames(list)]);
}

/**
 * Project a list of files to their client file names.
 */
function projectNames(files: UploadedFileContract[]): string[] {
    return files.map((file) => file.getClientFilename());
}

/**
 * Build the collection that a vector input names.
 */
function createVectorCollection(input: unknown): UploadedFileCollection {
    return new UploadedFileCollection(createVectorFiles((input as VectorCollectionInput).files));
}

/**
 * Get the string arguments of a vector input.
 */
function vectorArgs(input: unknown): string[] {
    return (input as VectorCollectionInput).args.map(String);
}

/**
 * Call a copying method of a collection, and project both the copy and the original.
 */
function callVectorCopy(
    input: unknown,
    copy: (collection: UploadedFileCollection, files: Record<string, UploadedFileContract[]>) => UploadedFileCollection,
): { result: [string, string[]][]; original: [string, string[]][] } {
    const collection = createVectorCollection(input);
    const result = copy(collection, createVectorFiles((input as VectorCollectionInput).args[0] as VectorFiles));

    return {
        result: projectVectorFiles(result.getAll()),
        original: projectVectorFiles(collection.getAll()),
    };
}

const avatar = new UploadedFile('/tmp/avatar');
const banner = new UploadedFile('/tmp/banner');

describe('UploadedFileCollection', () => {
    it('looks up files by key', () => {
        const collection = new UploadedFileCollection({ avatar: [avatar], banner: [banner] });

        expect(collection.has('avatar')).toBe(true);
        expect(collection.has('missing')).toBe(false);
        expect(collection.get('avatar')).toBe(avatar);
        expect(() => collection.get('missing')).toThrow(
            new UploadedFileInvalidKeyException("The provided key 'missing' does not exist in the collection"),
        );
    });

    it('filters files with getAll, getOnly, and getAllExcept', () => {
        const collection = new UploadedFileCollection({ avatar: [avatar], banner: [banner] });

        expect(Object.keys(collection.getAll())).toHaveLength(2);
        expect(collection.getOnly('avatar')).toStrictEqual({ avatar: [avatar] });
        expect(collection.getAllExcept('avatar')).toStrictEqual({ banner: [banner] });
    });

    it('replaces and merges files immutably', () => {
        const collection = new UploadedFileCollection({ avatar: [avatar] });

        expect(collection.with({ banner: [banner] }).getAll()).toStrictEqual({ banner: [banner] });
        expect(collection.withAdded({ banner: [banner] }).getAll()).toStrictEqual({
            avatar: [avatar],
            banner: [banner],
        });
        expect(collection.getAll()).toStrictEqual({ avatar: [avatar] });
    });

    it('keeps its files when a caller changes a list', () => {
        const files = { files: [avatar] };
        const collection = new UploadedFileCollection(files);
        const replaced = collection.with(files);

        files.files.pop();
        collection.getValues('files').pop();
        collection.getAll()['files']?.pop();
        collection.getOnly('files')['files']?.pop();
        collection.getAllExcept('name')['files']?.pop();

        expect(collection.getValues('files')).toStrictEqual([avatar]);
        expect(replaced.getValues('files')).toStrictEqual([avatar]);
    });

    it('keeps every file of a name', () => {
        const collection = new UploadedFileCollection({ files: [avatar] }).withAdded({ files: [banner] });

        expect(collection.get('files')).toBe(avatar);
        expect(collection.getValues('files')).toStrictEqual([avatar, banner]);
        expect(collection.getValues('constructor')).toStrictEqual([]);
    });

    it.each([
        ['a string', 'nope'],
        ['a single file', avatar],
        ['an empty list', []],
        ['a list with null', [avatar, null]],
        ['a list with a string', [avatar, 'nope']],
        ['a list with another object', [{}]],
    ])('rejects %s as the files of a name', (_case, files) => {
        expect(() => new UploadedFileCollection({ bad: files as never })).toThrow(
            new UploadedFileInvalidParamException(
                "The value of 'bad' must be a list of uploaded files that is not empty",
            ),
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectVectorFiles(createVectorCollection(input).getAll()),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                createVectorCollection(input)
                    .get(vectorArgs(input)[0] ?? '')
                    .getClientFilename(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.get-values'))(
        'get-values: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectNames(createVectorCollection(input).getValues(vectorArgs(input)[0] ?? '')),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.has'))(
        'has: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                createVectorCollection(input).has(vectorArgs(input)[0] ?? ''),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectVectorFiles(createVectorCollection(input).getOnly(...vectorArgs(input))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectVectorFiles(createVectorCollection(input).getAllExcept(...vectorArgs(input))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.with'))(
        'with: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callVectorCopy(input, (collection, files) => collection.with(files)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.file.collection.uploaded-file-collection.with-added'))(
        'with-added: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callVectorCopy(input, (collection, files) => collection.withAdded(files)),
            );
        },
    );
});
