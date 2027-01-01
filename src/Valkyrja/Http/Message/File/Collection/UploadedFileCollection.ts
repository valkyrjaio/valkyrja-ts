/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { UploadedFileCollectionContract } from './Contract/UploadedFileCollectionContract.ts';
import type { UploadedFileContract } from '../Contract/UploadedFileContract.ts';
import { UploadedFileInvalidKeyException } from '../Throwable/Exception/UploadedFileInvalidKeyException.ts';
import { UploadedFileInvalidParamException } from '../Throwable/Exception/UploadedFileInvalidParamException.ts';
import { ObjectFactory } from '../../../../Type/Object/Factory/ObjectFactory.ts';

export class UploadedFileCollection implements UploadedFileCollectionContract {
    protected files: Record<string, UploadedFileContract[]>;

    constructor(files: Record<string, UploadedFileContract[]> = {}) {
        this.validateFiles(files);
        this.files = this.copyLists(files);
    }

    has(key: string): boolean {
        return Object.hasOwn(this.files, key);
    }

    get(key: string): UploadedFileContract {
        const [file] = this.getValues(key);
        if (file === undefined) {
            throw new UploadedFileInvalidKeyException(`The provided key '${key}' does not exist in the collection`);
        }
        return file;
    }

    getValues(key: string): UploadedFileContract[] {
        return this.has(key) ? [...(this.files[key] as UploadedFileContract[])] : [];
    }

    getAll(): Record<string, UploadedFileContract[]> {
        return this.copyLists(this.files);
    }

    getOnly(...keys: string[]): Record<string, UploadedFileContract[]> {
        return Object.fromEntries(Object.entries(this.getAll()).filter(([name]) => keys.includes(name)));
    }

    getAllExcept(...keys: string[]): Record<string, UploadedFileContract[]> {
        return Object.fromEntries(Object.entries(this.getAll()).filter(([name]) => !keys.includes(name)));
    }

    with(collection: Record<string, UploadedFileContract[]>): this {
        this.validateFiles(collection);
        const clone = ObjectFactory.clone(this);
        clone.files = this.copyLists(collection);
        return clone;
    }

    withAdded(collection: Record<string, UploadedFileContract[]>): this {
        this.validateFiles(collection);
        const clone = ObjectFactory.clone(this);
        const added = Object.entries(collection).map(([name, files]) => [name, [...this.getValues(name), ...files]]);
        clone.files = { ...this.files, ...(Object.fromEntries(added) as Record<string, UploadedFileContract[]>) };
        return clone;
    }

    protected validateFiles(collection: Record<string, unknown>): void {
        for (const [name, files] of Object.entries(collection)) {
            if (!Array.isArray(files) || files.length === 0 || !files.every((file) => this.isUploadedFile(file))) {
                throw new UploadedFileInvalidParamException(
                    `The value of '${name}' must be a list of uploaded files that is not empty`,
                );
            }
        }
    }

    protected isUploadedFile(file: unknown): boolean {
        return file !== null && typeof file === 'object' && 'getStream' in file;
    }

    /**
     * Copy each list, so that a caller cannot change the values of a collection.
     */
    protected copyLists(lists: Record<string, UploadedFileContract[]>): Record<string, UploadedFileContract[]> {
        return Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, [...list]]));
    }
}
