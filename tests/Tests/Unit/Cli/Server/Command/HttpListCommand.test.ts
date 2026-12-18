/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { CliConfig } from '../../../../../../src/Valkyrja/Application/Data/CliConfig.ts';
import { HttpConfig } from '../../../../../../src/Valkyrja/Application/Data/HttpConfig.ts';
import { HttpApplicationComponentProvider } from '../../../../../../src/Valkyrja/Application/Provider/HttpApplicationComponentProvider.ts';
import { CliInteractionConfig } from '../../../../../../src/Valkyrja/Cli/Interaction/Data/CliInteractionConfig.ts';
import { ExitCode } from '../../../../../../src/Valkyrja/Cli/Interaction/Enum/ExitCode.ts';
import { OutputFactory } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { Route as CliRoute } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { HttpListCommand } from '../../../../../../src/Valkyrja/Cli/Server/Command/HttpListCommand.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { DynamicRoute } from '../../../../../../src/Valkyrja/Http/Routing/Data/DynamicRoute.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { WelcomeComponentProviderFixture } from '../../../../Fixtures/Application/Entry/WelcomeComponentProviderFixture.ts';

import type { CliHttpConfigContract } from '../../../../../../src/Valkyrja/Application/Data/Contract/CliHttpConfigContract.ts';
import type { HttpApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/HttpApplicationContract.ts';
import type { OutputContract as CliOutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

const httpHandler = (): ResponseContract => ({}) as unknown as ResponseContract;
const cliHandler = (): CliOutputContract => new OutputFactory().createOutput();
const cliRoute = new CliRoute('http:list', 'List routes', cliHandler);
const outputFactory = (): OutputFactory => new OutputFactory(new CliInteractionConfig());
const cliHttpConfig = (httpConfig: HttpConfig = new HttpConfig()): CliHttpConfigContract => ({ httpConfig });

function textOf(output: CliOutputContract): string {
    return output
        .getMessages()
        .map((message) => message.getText())
        .join('');
}

// Replaces the Http boot with an application whose container holds the given collection.
function bootWith(collection: RouteCollection): void {
    const container = new Container();
    container.setSingleton(HttpRoutingServiceId.RouteCollectionContract, collection);

    vi.spyOn(
        HttpListCommand.prototype as unknown as { getHttpApplication: () => HttpApplicationContract },
        'getHttpApplication',
    ).mockReturnValue({ getContainer: () => container } as unknown as HttpApplicationContract);
}

describe('HttpListCommand', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('lists routes including dynamic regexes', () => {
        const collection = new RouteCollection();
        collection.add(new Route('/users', 'users.index', httpHandler, [RequestMethod.GET]));
        collection.add(
            new DynamicRoute('/users/{id}', 'users.show', '/users/(\\d+)', [], httpHandler, [RequestMethod.GET]),
        );
        // A dynamic route with an unbuilt (empty) regex exercises the no-regex branch.
        collection.add(new DynamicRoute('/posts/{id}', 'posts.show', '', [], httpHandler, [RequestMethod.GET]));
        bootWith(collection);

        const output = new HttpListCommand(new CliConfig(), cliRoute, outputFactory(), cliHttpConfig()).run();

        const text = textOf(output);
        expect(text).toContain('/users');
        expect(text).toContain('users.index');
        expect(text).toContain('Regex:');
    });

    it('returns an error when there are no routes', () => {
        bootWith(new RouteCollection());

        const output = new HttpListCommand(new CliConfig(), cliRoute, outputFactory(), cliHttpConfig()).run();

        expect(output.getExitCode()).toBe(ExitCode.ERROR);
        expect(textOf(output)).toContain('No routes were found');
    });

    it('returns an error when the config does not configure Http', () => {
        const output = new HttpListCommand(new CliConfig(), cliRoute, outputFactory(), null).run();

        expect(output.getExitCode()).toBe(ExitCode.ERROR);
        expect(textOf(output)).toContain('Http is not configured');
    });

    it('boots a fresh Http application from the configured Http config', () => {
        const httpConfig = new HttpConfig(
            'App',
            process.cwd(),
            '1.0.0',
            'production',
            false,
            'UTC',
            'some_secret_app_key',
            'App/Provider/Data',
            'App/Provider/Data',
            [new HttpApplicationComponentProvider(), new WelcomeComponentProviderFixture()],
        );

        const output = new HttpListCommand(new CliConfig(), cliRoute, outputFactory(), cliHttpConfig(httpConfig)).run();

        expect(output.getExitCode()).toBe(ExitCode.SUCCESS);
        expect(textOf(output)).toContain('welcome');
    });

    it('exposes help text', () => {
        expect(HttpListCommand.help().getText()).toContain('routes');
    });
});
