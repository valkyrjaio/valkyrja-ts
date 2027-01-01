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
 *
 * The TS collection holds one file for each name, so a list of one file passes as that file, and a longer list
 * passes as the list, which the collection rejects.
 */
function createVectorFiles(files: VectorFiles): Record<string, UploadedFileContract> {
    return Object.fromEntries(
        Object.entries(files).map(([name, list]): [string, UploadedFileContract] => {
            const created = list.map((file) =>
                file === null ? null : new UploadedFile(null, new Stream(), null, 0, file.fileName),
            );

            return [name, (created.length === 1 ? created[0] : created) as UploadedFileContract];
        }),
    );
}

/**
 * Project the files of a collection to a list of name and client file names.
 */
function projectVectorFiles(files: Record<string, UploadedFileContract>): [string, string[]][] {
    return Object.entries(files).map(([name, file]): [string, string[]] => [name, [file.getClientFilename()]]);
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
    copy: (collection: UploadedFileCollection, files: Record<string, UploadedFileContract>) => UploadedFileCollection,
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
        const collection = new UploadedFileCollection({ avatar, banner });

        expect(collection.has('avatar')).toBe(true);
        expect(collection.has('missing')).toBe(false);
        expect(collection.get('avatar')).toBe(avatar);
        expect(() => collection.get('missing')).toThrow(
            new UploadedFileInvalidKeyException("The provided key 'missing' does not exist in the collection"),
        );
    });

    it('filters files with getAll, getOnly, and getAllExcept', () => {
        const collection = new UploadedFileCollection({ avatar, banner });

        expect(Object.keys(collection.getAll())).toHaveLength(2);
        expect(collection.getOnly('avatar')).toStrictEqual({ avatar });
        expect(collection.getAllExcept('avatar')).toStrictEqual({ banner });
    });

    it('replaces and merges files immutably', () => {
        const collection = new UploadedFileCollection({ avatar });

        expect(collection.with({ banner }).getAll()).toStrictEqual({ banner });
        expect(collection.withAdded({ banner }).getAll()).toStrictEqual({ avatar, banner });
        expect(collection.getAll()).toStrictEqual({ avatar });
    });

    it('rejects values that are not uploaded files', () => {
        expect(() => new UploadedFileCollection({ bad: 'nope' as never })).toThrow(UploadedFileInvalidParamException);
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
            await VectorAssertFixture.assertVector(vectorCase, context, (): never =>
                VectorAssertFixture.unsupported('TS has no UploadedFileCollection.getValues'),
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
