/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { type IncomingMessage, Server, type ServerResponse } from 'node:http';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Config } from '../../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { ContainerData } from '../../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { NodeApp } from '../../../../../../../src/Valkyrja/Http/Application/Entry/Node/NodeApp.ts';
import { NodeServerRequestFixture } from '../../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { ApplicationContract } from '../../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { HttpConfigContract } from '../../../../../../../src/Valkyrja/Http/Application/Data/Contract/HttpConfigContract.ts';

const nodeRequest = NodeServerRequestFixture.make();
const nodeResponse = new NodeServerResponseFixture().asServerResponse();

describe('NodeApp', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('run bootstraps once and starts a server that dispatches to child scopes', () => {
        const bootstrapped = {
            getContainer: () => ({ getData: () => new ContainerData() }),
        } as unknown as ApplicationContract;
        vi.spyOn(NodeApp, 'bootstrap').mockReturnValue(bootstrapped);
        const handleSpy = vi.spyOn(NodeApp, 'handle').mockResolvedValue();

        // Double the runtime seams so no real socket is created or bound.
        let capturedHandler: ((request: IncomingMessage, response: ServerResponse) => void) | undefined;
        const server = new Server();
        const createServer = vi.spyOn(NodeApp, 'createServer').mockImplementation((handler) => {
            capturedHandler = handler;

            return server;
        });
        const listen = vi.spyOn(NodeApp, 'listen').mockImplementation(() => {});

        NodeApp.run(new Config() as unknown as HttpConfigContract, 8080);

        expect(createServer).toHaveBeenCalledTimes(1);
        expect(listen).toHaveBeenCalledWith(server, 8080);

        // Drive the captured connection handler to cover the request callback.
        capturedHandler?.(nodeRequest, nodeResponse);
        expect(handleSpy).toHaveBeenCalledTimes(1);
    });

    it('run defaults to port 3000 when none is given', () => {
        const bootstrapped = {
            getContainer: () => ({ getData: () => new ContainerData() }),
        } as unknown as ApplicationContract;
        vi.spyOn(NodeApp, 'bootstrap').mockReturnValue(bootstrapped);
        vi.spyOn(NodeApp, 'handle').mockResolvedValue();
        vi.spyOn(NodeApp, 'createServer').mockReturnValue(new Server());
        const listen = vi.spyOn(NodeApp, 'listen').mockImplementation(() => {});

        NodeApp.run(new Config() as unknown as HttpConfigContract);

        expect(listen).toHaveBeenCalledWith(expect.anything(), 3000);
    });

    it('createServer creates a server that passes each request to the handler', () => {
        const handler = vi.fn();

        NodeApp.createServer(handler).emit('request', nodeRequest, nodeResponse);

        expect(handler).toHaveBeenCalledExactlyOnceWith(nodeRequest, nodeResponse);
    });

    it('listen binds the server to the given port', () => {
        const server = new Server();
        const listen = vi.spyOn(server, 'listen').mockReturnValue(server);

        NodeApp.listen(server, 8080);

        expect(listen).toHaveBeenCalledExactlyOnceWith(8080);
    });
});
