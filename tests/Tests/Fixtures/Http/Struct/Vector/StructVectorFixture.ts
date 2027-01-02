/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';

/**
 * Reads the fields of the struct fixtures that the struct vectors name.
 */
export class StructVectorFixture {
    /**
     * Get the names of the fields that a request struct fixture declares.
     */
    static getRequestFields(path: string): string[] {
        return StructVectorFixture.getFields(path) as string[];
    }

    /**
     * Get the names of the list fields that a request struct fixture declares, or undefined when it names none.
     */
    static getRequestListFields(path: string): string[] | undefined {
        return (JSON.parse(readFileSync(path, 'utf8')) as { listFields?: string[] }).listFields;
    }

    /**
     * Get the output name of each field that a response struct fixture declares.
     */
    static getResponseFields(path: string): Record<string, string> {
        return StructVectorFixture.getFields(path) as Record<string, string>;
    }

    /**
     * Get the fields that a struct fixture declares.
     */
    private static getFields(path: string): unknown {
        return (JSON.parse(readFileSync(path, 'utf8')) as { fields: unknown }).fields;
    }
}
