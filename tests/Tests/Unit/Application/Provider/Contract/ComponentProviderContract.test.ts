/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ObjectCopy } from '@valkyrjaio/ci-forseti/Support/ObjectCopy.ts';
import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorCase } from '@valkyrjaio/ci-forseti/Vector/Data/VectorCase.ts';
import { Comparison } from '@valkyrjaio/ci-forseti/Vector/Enum/Comparison.ts';
import { describe, expect, it } from 'vitest';

import { ComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';
import { ComponentProviderContract as CliComponentProviderContract } from '../../../../../../src/Valkyrja/Cli/Application/Provider/Contract/ComponentProviderContract.ts';
import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ComponentProviderContract as HttpComponentProviderContract } from '../../../../../../src/Valkyrja/Http/Application/Provider/Contract/ComponentProviderContract.ts';
import { FrameworkProviderFixture } from '../../../../Fixtures/Application/Vector/FrameworkProviderFixture.ts';
import { ValkyrjaFixture } from '../../../../Fixtures/Application/Kernel/ValkyrjaFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

const app = new ValkyrjaFixture(new Container(), new Config());
const components = await FrameworkProviderFixture.findComponents();
const unbuilt = VectorLoaderFixture.createManifest().getUnbuiltProviders();
const providerRows = VectorLoaderFixture.provide('application.provider.component-provider.provider-lists').map(
    ({ input }) => input as { component: string; optional?: boolean },
);

/**
 * Report whether this port has no component provider for a row, and the row allows that.
 */
function isLeftOut({ input }: VectorCase): boolean {
    const { component, optional } = input as { component: string; optional?: boolean };

    return unbuilt.includes(component) || (optional === true && !components.has(component));
}

/**
 * Remove the name of each component that a port can leave out.
 */
function withoutOptional(names: string[]): string[] {
    return names.filter((name) => !providerRows.some((row) => row.component === name && row.optional === true));
}

/**
 * Remove the name of each component that this port has not built.
 */
function withoutUnbuilt(names: string[]): string[] {
    return names.filter((name) => !unbuilt.includes(name));
}

/**
 * Get the providers of one type that a component lists.
 */
function getProviders(component: ComponentProviderContract, type: string): object[] {
    switch (type) {
        case 'container':
            return component.getContainerProviders(app);
        case 'event':
            return component.getEventProviders(app);
        case 'http':
            return HttpComponentProviderContract.instanceOf(component) ? component.getHttpProviders(app) : [];
        case 'cli':
            return CliComponentProviderContract.instanceOf(component) ? component.getCliProviders(app) : [];
        default:
            throw new VectorDefectException(`The test reads no provider list \`${type}\``);
    }
}

/**
 * Make a check of the whole provider table, which finds nothing and is a gap while the component is not declared.
 */
function makeCheck(): VectorCase {
    return new VectorCase(
        'the-whole-provider-table',
        'application',
        null,
        [],
        null,
        false,
        null,
        Comparison.EXACT,
        VectorLoaderFixture.createManifest().getDeclaredComponents().includes('application'),
    );
}

describe('ComponentProviderContract', () => {
    it('instanceOf is true for an object exposing getComponentProviders', () => {
        expect(ComponentProviderContract.instanceOf({ getComponentProviders: (): [] => [] })).toBe(true);
    });

    it('instanceOf is false for non-providers', () => {
        expect(ComponentProviderContract.instanceOf(null)).toBe(false);
        expect(ComponentProviderContract.instanceOf({})).toBe(false);
        expect(ComponentProviderContract.instanceOf('getComponentProviders')).toBe(false);
    });

    it.for(
        VectorLoaderFixture.provide('application.provider.component-provider.provider-lists').filter(
            (vectorCase) => !isLeftOut(vectorCase),
        ),
    )('application.provider.component-provider.provider-lists: $id', async (vectorCase, context) => {
        const expected = vectorCase.expect as { components: string[] };

        await VectorAssertFixture.assertVector(
            ObjectCopy.create(vectorCase, {
                expect: { ...expected, components: withoutUnbuilt(withoutOptional(expected.components)) },
            }),
            context,
            (input) => {
                const { component: name } = input as { component: string };
                const component =
                    components.get(name) ?? VectorAssertFixture.unsupported(`no component provider \`${name}\``);

                return {
                    components: withoutOptional(FrameworkProviderFixture.namesOf(component.getComponentProviders(app))),
                    container: FrameworkProviderFixture.namesOf(component.getContainerProviders(app)),
                    event: FrameworkProviderFixture.namesOf(component.getEventProviders(app)),
                    http: HttpComponentProviderContract.instanceOf(component)
                        ? FrameworkProviderFixture.namesOf(component.getHttpProviders(app))
                        : null,
                    cli: CliComponentProviderContract.instanceOf(component)
                        ? FrameworkProviderFixture.namesOf(component.getCliProviders(app))
                        : null,
                    // This port has no component provider contract for Grpc and Queue.
                    grpc: null,
                    queue: null,
                };
            },
        );
    });

    it.for(VectorLoaderFixture.provide('application.provider.component-provider.unlisted-providers'))(
        'application.provider.component-provider.unlisted-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { type, provider } = input as { type: string; provider: string };

                return [...components].flatMap(([name, component]) =>
                    FrameworkProviderFixture.namesOf(getProviders(component, type)).includes(provider) ? [name] : [],
                );
            });
        },
    );

    it('every component provider of the framework has a row in the provider table', async (context) => {
        const rows = providerRows.map(({ component }) => component);

        await VectorAssertFixture.assertVector(makeCheck(), context, () =>
            [...components.keys()].filter((name) => !rows.includes(name)),
        );
    });

    it('parity.json names no unbuilt component provider that exists or that has no row', () => {
        const rows = providerRows.map(({ component }) => component);

        expect(unbuilt.filter((name) => components.has(name) || !rows.includes(name))).toStrictEqual([]);
    });

    it.for([
        ['container', 'ServiceProvider'],
        ['event', 'ListenerProvider'],
        ['http', 'HttpRouteProvider'],
        ['cli', 'CliRouteProvider'],
    ] as const)('a component lists every %s provider of the framework', async ([type, suffix], context) => {
        const listed = [...components.values()].flatMap((component) =>
            FrameworkProviderFixture.namesOf(getProviders(component, type)),
        );
        const unlisted = VectorLoaderFixture.provide('application.provider.component-provider.unlisted-providers')
            .map(({ input }) => input as { type: string; provider: string })
            .filter((row) => row.type === type)
            .map(({ provider }) => provider);
        const providers = await FrameworkProviderFixture.find(suffix);

        await VectorAssertFixture.assertVector(makeCheck(), context, () =>
            [...providers.keys()].filter((name) => !listed.includes(name) && !unlisted.includes(name)),
        );
    });
});
