/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Argument } from '../../../../../../src/Valkyrja/Cli/Interaction/Argument/Argument.ts';
import { Input } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Option } from '../../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { InputVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/InputVectorContract.ts';

describe('Input', () => {
    it('uses the framework defaults', () => {
        const input = new Input();

        expect(input.getCaller()).toBe('valkyrja');
        expect(input.getCommandName()).toBe('list');
        expect(input.getArguments()).toHaveLength(0);
        expect(input.getOptions()).toHaveLength(0);
    });

    it('withCaller and withCommandName return immutable clones', () => {
        const input = new Input();

        expect(input.withCaller('cli').getCaller()).toBe('cli');
        expect(input.withCommandName('build').getCommandName()).toBe('build');
        expect(input.getCaller()).toBe('valkyrja');
    });

    it('manages arguments immutably', () => {
        const input = new Input().withArguments(new Argument('a'), new Argument('b'));

        expect(input.getArguments()).toHaveLength(2);
        expect(input.withAddedArgument(new Argument('c')).getArguments()).toHaveLength(3);
        expect(
            input
                .withoutArgument('a')
                .getArguments()
                .map((a) => a.getValue()),
        ).toStrictEqual(['b']);
        expect(input.withoutArguments().getArguments()).toHaveLength(0);
    });

    it('manages options immutably and supports lookups', () => {
        const input = new Input().withOptions(new Option('verbose'), new Option('verbose'), new Option('quiet'));

        expect(input.getOptions()).toHaveLength(3);
        expect(input.getOption('verbose')).toHaveLength(2);
        expect(input.hasOption('quiet')).toBe(true);
        expect(input.hasOption('missing')).toBe(false);
        expect(input.withAddedOption(new Option('debug')).getOptions()).toHaveLength(4);
        expect(
            input
                .withoutOption('verbose')
                .getOptions()
                .map((o) => o.getName()),
        ).toStrictEqual(['quiet']);
        expect(input.withoutOptions().getOptions()).toHaveLength(0);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.input.input.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                InteractionVectorFixture.projectInput(
                    InteractionVectorFixture.createInput(input as InputVectorContract),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.input.input.get-option'))(
        'get-option: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as InputVectorContract & { name: string };
                return InteractionVectorFixture.projectOptions(
                    InteractionVectorFixture.createInput(vector).getOption(vector.name),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.input.input.has-option'))(
        'has-option: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as InputVectorContract & { name: string };
                return InteractionVectorFixture.createInput(vector).hasOption(vector.name);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.input.input.without-argument'))(
        'without-argument: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as InputVectorContract & { value: string };
                return InteractionVectorFixture.projectArguments(
                    InteractionVectorFixture.createInput(vector).withoutArgument(vector.value).getArguments(),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('cli.interaction.input.input.without-option'))(
        'without-option: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as InputVectorContract & { name: string };
                return InteractionVectorFixture.projectOptions(
                    InteractionVectorFixture.createInput(vector).withoutOption(vector.name).getOptions(),
                );
            });
        },
    );
});
