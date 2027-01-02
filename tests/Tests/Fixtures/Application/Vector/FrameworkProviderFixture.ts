/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

import type { ComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

/**
 * Finds the providers of the framework, and names each one by its neutral name.
 */
export class FrameworkProviderFixture {
    /**
     * Find each class of the framework whose name ends with a suffix, by its neutral name.
     */
    static async find<T>(suffix: string): Promise<Map<string, new () => T>> {
        const source = fileURLToPath(new URL('../../../../../src/', import.meta.url));
        const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
            .filter((file): boolean => file.endsWith(`${suffix}.ts`))
            .sort();
        const found = new Map<string, new () => T>();

        for (const file of files) {
            const module = (await import(pathToFileURL(join(source, file)).href)) as Record<string, new () => T>;
            const provider = module[basename(file, '.ts')];

            if (provider === undefined) {
                throw new VectorDefectException(`The file \`${file}\` does not export a class of its name`);
            }

            const name = FrameworkProviderFixture.nameOf(provider.name);

            if (found.has(name)) {
                throw new VectorDefectException(`Two providers have the neutral name \`${name}\``);
            }

            found.set(name, provider);
        }

        return found;
    }

    /**
     * Find each component provider of the framework, by its neutral name.
     */
    static async findComponents(): Promise<Map<string, ComponentProviderContract>> {
        const classes = await FrameworkProviderFixture.find<ComponentProviderContract>('ComponentProvider');

        return new Map(
            [...classes].map(([name, provider]): [string, ComponentProviderContract] => [name, new provider()]),
        );
    }

    /**
     * Get the neutral name of each provider, in order.
     */
    static namesOf(providers: object[]): string[] {
        return providers.map((provider): string => FrameworkProviderFixture.nameOf(provider.constructor.name));
    }

    /**
     * Get the neutral name of a provider class: the name without its type, in kebab case.
     */
    private static nameOf(className: string): string {
        return className
            .replace(/(Component|Service|Listener|CliRoute|HttpRoute)Provider$/, '')
            .replace(/(?<!^)[A-Z]/g, '-$&')
            .toLowerCase();
    }
}
