/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Argument } from '../../../../../../src/Valkyrja/Cli/Interaction/Argument/Argument.ts';
import { CliInteractionConfig } from '../../../../../../src/Valkyrja/Cli/Interaction/Data/CliInteractionConfig.ts';
import { OutputFactory } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { ArgumentParameter } from '../../../../../../src/Valkyrja/Cli/Routing/Data/ArgumentParameter.ts';
import { Route } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { ListBashCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/ListBashCommand.ts';

import { RouteVectorFixture } from '../../../../Fixtures/Cli/Vector/RouteVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

const handler = (): OutputContract => new OutputFactory().createOutput();
const outputFactory = (): OutputFactory => new OutputFactory(new CliInteractionConfig());

function textOf(output: OutputContract): string {
    return output
        .getMessages()
        .map((message) => message.getText())
        .join('');
}

describe('ListBashCommand', () => {
    it('lists all command names for bash completion', () => {
        const collection = new RouteCollection().add(new Route('build', 'd', handler), new Route('test', 'd', handler));
        const output = new ListBashCommand(new Route('list:bash', 'd', handler), collection, outputFactory()).run();

        expect(textOf(output)).toBe('build test');
    });

    it('strips the namespace prefix when a namespace argument is given', () => {
        const collection = new RouteCollection().add(
            new Route('app:build', 'd', handler),
            new Route('db:migrate', 'd', handler),
        );
        const route = new Route('list:bash', 'd', handler).withArguments(
            new ArgumentParameter('namespace', 'ns').withArguments(new Argument('app:')),
        );
        const output = new ListBashCommand(route, collection, outputFactory()).run();

        expect(textOf(output)).toBe('build');
    });

    it('lists every command when the namespace argument is declared but not spelled', () => {
        const collection = new RouteCollection().add(
            new Route('app:build', 'd', handler),
            new Route('db:migrate', 'd', handler),
        );
        const route = new Route('list:bash', 'd', handler).withArguments(new ArgumentParameter('namespace', 'ns'));
        const output = new ListBashCommand(route, collection, outputFactory()).run();

        expect(textOf(output)).toBe('app:build db:migrate');
    });

    it('exposes help text', () => {
        expect(ListBashCommand.help().getText()).toContain('bash');
    });

    it.for(VectorLoaderFixture.provide('cli.server.command.list-bash-command.run'))(
        'run: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as { routes: string[]; namespace: string | null };
                const route = RouteVectorFixture.createRoute({
                    name: 'list:bash',
                    arguments: [{ name: 'namespace', arguments: vector.namespace === null ? [] : [vector.namespace] }],
                });
                return textOf(
                    new ListBashCommand(
                        route,
                        RouteVectorFixture.createCollection(vector.routes),
                        outputFactory(),
                    ).run(),
                );
            });
        },
    );
});
