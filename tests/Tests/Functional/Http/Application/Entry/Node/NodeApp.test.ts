/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { type IncomingMessage, Server, type ServerResponse } from 'node:http';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { HttpApplicationServiceId } from '../../../../../../../src/Valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';
import { ApplicationServiceId } from '../../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { CliApplicationServiceId } from '../../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { HttpConfig } from '../../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';
import { HttpApplicationComponentProvider } from '../../../../../../../src/Valkyrja/Http/Application/Provider/HttpApplicationComponentProvider.ts';
import { Directory } from '../../../../../../../src/Valkyrja/Application/Directory/Directory.ts';
import { NodeApp } from '../../../../../../../src/Valkyrja/Http/Application/Entry/Node/NodeApp.ts';
import { ContainerServiceId } from '../../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { NodeServerRequestFixture } from '../../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';
import { WelcomeComponentProviderFixture } from '../../../../../Fixtures/Application/Entry/WelcomeComponentProviderFixture.ts';

// A debug config discovers routes at runtime, so it functions against an empty data cache.
const welcomeConfig = (): HttpConfig =>
    new HttpConfig(
        'App',
        process.cwd(),
        '1.0.0',
        'production',
        true,
        'UTC',
        'some_secret_app_key',
        'App/Provider/Data',
        'App/Provider/Data',
        [new HttpApplicationComponentProvider(), new WelcomeComponentProviderFixture()],
    );

describe('NodeApp (functional)', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('bootstraps a worker application once and registers the core services', () => {
        NodeApp.directory(Directory.basePath);

        const app = NodeApp.bootstrap(welcomeConfig());
        const container = app.getContainer();

        expect(container).toBeInstanceOf(Container);
        expect(container.has(HttpApplicationServiceId.HttpConfigContract)).toBe(true);
        expect(container.has(CliApplicationServiceId.CliConfigContract)).toBe(false);
        expect(container.has(ContainerServiceId.Contract)).toBe(true);
        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(HttpApplicationServiceId.ApplicationContract)).toBe(app);
    });

    it('serves a live GET / end to end through run(), writing the response back', async () => {
        NodeApp.directory(Directory.basePath);

        // Double only the runtime seams: capture the connection handler run()
        // registers and swallow the socket bind, so no real port is opened.
        let connectionHandler: ((request: IncomingMessage, response: ServerResponse) => void) | undefined;
        vi.spyOn(NodeApp, 'createServer').mockImplementation((handler) => {
            connectionHandler = handler;

            return new Server();
        });
        vi.spyOn(NodeApp, 'listen').mockImplementation(() => {});

        NodeApp.run(welcomeConfig());

        expect(connectionHandler).toBeDefined();

        // Drive the captured handler with a real request against a capturing
        // response — exercising the full per-request child scope a live socket would.
        const nodeResponse = new NodeServerResponseFixture();
        connectionHandler?.(NodeServerRequestFixture.make('/', 'GET'), nodeResponse.asServerResponse());

        await vi.waitFor(() => {
            expect(nodeResponse.ended).toBe(true);
        });
        expect(nodeResponse.statusCode).toBe(StatusCode.OK);
        expect(nodeResponse.body).toContain('Welcome!');
    });

    it('bootstraps once and serves each request from an isolated child scope', async () => {
        NodeApp.directory(Directory.basePath);

        const bootstrapSpy = vi.spyOn(NodeApp, 'bootstrap');
        const childContainers = vi.spyOn(NodeApp, 'getChildContainer');

        let connectionHandler: ((request: IncomingMessage, response: ServerResponse) => void) | undefined;
        vi.spyOn(NodeApp, 'createServer').mockImplementation((handler) => {
            connectionHandler = handler;

            return new Server();
        });
        vi.spyOn(NodeApp, 'listen').mockImplementation(() => {});

        NodeApp.run(welcomeConfig());

        // Two live requests through the same booted worker.
        const first = new NodeServerResponseFixture();
        const second = new NodeServerResponseFixture();
        connectionHandler?.(NodeServerRequestFixture.make('/', 'GET'), first.asServerResponse());
        connectionHandler?.(NodeServerRequestFixture.make('/', 'GET'), second.asServerResponse());

        await vi.waitFor(() => {
            expect(first.ended && second.ended).toBe(true);
        });

        // The application is bootstrapped exactly once, but each request gets its
        // own child container — no state leaks between sibling requests.
        expect(bootstrapSpy).toHaveBeenCalledTimes(1);
        expect(childContainers).toHaveBeenCalledTimes(2);
        expect(childContainers.mock.results[0]?.value).not.toBe(childContainers.mock.results[1]?.value);
        expect(first.body).toContain('Welcome!');
        expect(second.body).toContain('Welcome!');
    });
});
