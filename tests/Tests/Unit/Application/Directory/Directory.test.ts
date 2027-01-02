/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Directory } from '../../../../../src/Valkyrja/Application/Directory/Directory.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

const BASE_PATH = '/base/path';
const SUB_PATH = '/sub/path';

/**
 * Call a path operation with the base path, the segments and the path of a vector.
 */
function callWithInput(input: unknown, call: (path?: string) => string): string {
    const { basePath, segments, path } = input as {
        basePath?: string;
        segments?: Record<string, string>;
        path: string | null;
    };
    const original = Object.fromEntries(Object.entries(Directory));

    for (const name of Object.keys(segments ?? {})) {
        if (!Object.hasOwn(Directory, name)) {
            throw new VectorDefectException(`The directory has no segment \`${name}\``);
        }
    }

    Object.assign(Directory, segments, basePath === undefined ? {} : { basePath });

    try {
        return path === null ? call() : call(path);
    } finally {
        Object.assign(Directory, original);
    }
}

describe('Directory', () => {
    let originalBasePath: string;

    beforeEach(() => {
        originalBasePath = Directory.basePath;
        Directory.basePath = BASE_PATH;
    });

    afterEach(() => {
        Directory.basePath = originalBasePath;
    });

    it('normalizes paths', () => {
        expect(Directory.path()).toBe('');
        expect(Directory.path('')).toBe('');
        expect(Directory.path('sub')).toBe('/sub');
        expect(Directory.path('/sub')).toBe('/sub');
    });

    it('resolves the base directory', () => {
        expect(Directory.baseDirectory()).toBe(BASE_PATH);
        expect(Directory.baseDirectory(SUB_PATH)).toBe(`${BASE_PATH}${SUB_PATH}`);
    });

    it('resolves first-level directories relative to the base', () => {
        expect(Directory.appDirectory()).toBe(`${BASE_PATH}/app`);
        expect(Directory.appDirectory(SUB_PATH)).toBe(`${BASE_PATH}/app${SUB_PATH}`);
        expect(Directory.dataDirectory()).toBe(`${BASE_PATH}/data`);
        expect(Directory.envDirectory()).toBe(`${BASE_PATH}/env`);
        expect(Directory.publicDirectory()).toBe(`${BASE_PATH}/public`);
        expect(Directory.resourcesDirectory()).toBe(`${BASE_PATH}/resources`);
        expect(Directory.srcDirectory()).toBe(`${BASE_PATH}/src`);
        expect(Directory.storageDirectory()).toBe(`${BASE_PATH}/storage`);
        expect(Directory.testsDirectory()).toBe(`${BASE_PATH}/tests`);
        expect(Directory.vendorDirectory()).toBe(`${BASE_PATH}/node_modules`);
    });

    it('resolves nested storage directories', () => {
        expect(Directory.frameworkStorageDirectory()).toBe(`${BASE_PATH}/storage/framework`);
        expect(Directory.logsStorageDirectory()).toBe(`${BASE_PATH}/storage/logs`);
        expect(Directory.frameworkStorageCacheDirectory()).toBe(`${BASE_PATH}/storage/framework/cache`);
        expect(Directory.frameworkStorageCacheDirectory(SUB_PATH)).toBe(
            `${BASE_PATH}/storage/framework/cache${SUB_PATH}`,
        );
    });

    it.for(VectorLoaderFixture.provide('application.directory.directory.app-path'))(
        'app-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.appDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.base-path'))(
        'base-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.baseDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.data-path'))(
        'data-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.dataDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.framework-storage-cache-path'))(
        'framework-storage-cache-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.frameworkStorageCacheDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.framework-storage-path'))(
        'framework-storage-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.frameworkStorageDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.logs-storage-path'))(
        'logs-storage-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.logsStorageDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.path'))(
        'path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.path(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.public-path'))(
        'public-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.publicDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.resources-path'))(
        'resources-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.resourcesDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.src-path'))(
        'src-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.srcDirectory(path)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('application.directory.directory.storage-path'))(
        'storage-path: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                callWithInput(input, (path) => Directory.storageDirectory(path)),
            );
        },
    );
});
