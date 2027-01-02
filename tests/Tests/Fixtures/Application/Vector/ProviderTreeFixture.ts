/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';
import type { ProviderTreeEntryVectorContract } from './Contract/ProviderTreeEntryVectorContract.ts';

/**
 * Builds the component providers that a provider tree of the shared cases defines.
 */
export class ProviderTreeFixture {
    private readonly entries: Record<string, ProviderTreeEntryVectorContract>;

    /**
     * One class for each component provider id, because the kernel compares component providers by class.
     */
    private readonly classes = new Map<string, new () => ComponentProviderContract>();

    /**
     * The id of each provider that this tree built.
     */
    private readonly ids = new WeakMap<object, string>();

    constructor(path: string) {
        const tree = JSON.parse(readFileSync(path, 'utf8')) as {
            componentProviders: Record<string, ProviderTreeEntryVectorContract>;
        };

        this.entries = tree.componentProviders;
    }

    /**
     * Build a new component provider for each id, in order.
     */
    make(ids: string[]): ComponentProviderContract[] {
        return ids.map((id): ComponentProviderContract => this.tag(id, new (this.getClass(id))()));
    }

    /**
     * Get the id of each provider, in order.
     */
    idsOf(providers: object[]): string[] {
        return providers.map((provider): string => this.ids.get(provider) ?? provider.constructor.name);
    }

    /**
     * Get the class of a component provider, and define it at its first use.
     */
    private getClass(id: string): new () => ComponentProviderContract {
        const known = this.classes.get(id);

        if (known !== undefined) {
            return known;
        }

        const entry = this.entries[id];

        if (entry === undefined) {
            throw new VectorDefectException(`The provider tree has no component provider \`${id}\``);
        }

        const defined = this.define(entry);

        this.classes.set(id, defined);

        return defined;
    }

    /**
     * Define the class of one component provider.
     */
    private define(entry: ProviderTreeEntryVectorContract): new () => ComponentProviderContract {
        const makeComponents = (): ComponentProviderContract[] => this.make(entry.components);
        const makeLeaves = (ids: string[]): object[] => ids.map((id): object => this.tag(id, {}));

        class TreeComponentProvider {
            getComponentProviders(_app: ApplicationContract): ComponentProviderContract[] {
                return makeComponents();
            }

            getContainerProviders(_app: ApplicationContract): object[] {
                return makeLeaves(entry.container);
            }

            getEventProviders(_app: ApplicationContract): object[] {
                return makeLeaves(entry.event);
            }
        }

        // A provider has the operation of a protocol only when its entry has the key of that protocol.
        for (const [name, ids] of [
            ['getHttpProviders', entry.http],
            ['getCliProviders', entry.cli],
        ] as const) {
            if (ids !== undefined) {
                Object.defineProperty(TreeComponentProvider.prototype, name, {
                    value: (): object[] => makeLeaves(ids),
                });
            }
        }

        // The kernel collects a provider and never calls it, so an object with no operation stands for each one.
        return TreeComponentProvider as unknown as new () => ComponentProviderContract;
    }

    /**
     * Record the id of a provider.
     */
    private tag<T extends object>(id: string, provider: T): T {
        this.ids.set(provider, id);

        return provider;
    }
}
