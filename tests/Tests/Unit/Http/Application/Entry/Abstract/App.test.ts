/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApplicationServiceId } from '../../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { Config } from '../../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { Container } from '../../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { HttpApplicationServiceId } from '../../../../../../../src/Valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';
import { HttpConfig } from '../../../../../../../src/Valkyrja/Http/Application/Data/HttpConfig.ts';
import { App } from '../../../../../../../src/Valkyrja/Http/Application/Entry/Abstract/App.ts';
import { Valkyrja } from '../../../../../../../src/Valkyrja/Http/Application/Kernel/Valkyrja.ts';
import { HttpRequestIncompleteBodyException } from '../../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { NodeServerRequestFixture } from '../../../../../Fixtures/Application/Entry/NodeServerRequestFixture.ts';
import { NodeServerResponseFixture } from '../../../../../Fixtures/Application/Entry/NodeServerResponseFixture.ts';

import type { ApplicationContract } from '../../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

describe('App', () => {
    const config = Object.assign(new HttpConfig(), { requestBodyLimit: 3 });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('getApplication builds the Http application with the given container', () => {
        const container = new Container();

        const app = App.getApplication(container, new HttpConfig());

        expect(app).toBeInstanceOf(Valkyrja);
        expect(app.getContainer()).toBe(container);
    });

    it('app binds the application and the config under both contracts', () => {
        const config = new HttpConfig();

        const app = App.app(config);
        const container = app.getContainer();

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(HttpApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(ApplicationServiceId.ConfigContract)).toBe(config);
        expect(container.getSingleton(HttpApplicationServiceId.HttpConfigContract)).toBe(config);
    });

    it('bindConfig binds a config of another protocol under the shared contract only', () => {
        const container = new Container();
        const config = new Config();

        App.bindConfig(config, container);

        expect(container.getSingleton(ApplicationServiceId.ConfigContract)).toBe(config);
        expect(container.has(HttpApplicationServiceId.HttpConfigContract)).toBe(false);
    });

    it('bindApplication binds an application of another protocol under the shared contract only', () => {
        const container = new Container();
        const app = { getContainer: () => container } as unknown as ApplicationContract;

        App.bindApplication(app, container);

        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.has(HttpApplicationServiceId.ApplicationContract)).toBe(false);
    });

    it('receives a request with its body', async () => {
        const response = new NodeServerResponseFixture();

        const request = await App.receiveRequest(
            config,
            NodeServerRequestFixture.make('/', 'POST', {}, [Buffer.from('abc')]),
            response.asServerResponse(),
        );

        expect(request?.getBody().getContents()).toBe('abc');
        expect(response.ended).toBe(false);
    });

    it('answers 413 to a body above the limit, and ends the answer after the whole request', async () => {
        const response = new NodeServerResponseFixture();
        const nodeRequest = NodeServerRequestFixture.make('/', 'POST', { 'content-length': '4' }, [
            Buffer.from('abcd'),
        ]);

        const request = await App.receiveRequest(config, nodeRequest, response.asServerResponse());

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(413);
        expect(response.headers).toStrictEqual({ connection: 'close', 'content-length': '0' });
        expect(response.flushed).toBe(true);
        expect(response.ended).toBe(false);
        await vi.waitFor(() => {
            expect(response.ended).toBe(true);
        });
        expect(nodeRequest.readableEnded).toBe(true);
    });

    it('answers 400 to a request that is not valid', async () => {
        const response = new NodeServerResponseFixture();

        const request = await App.receiveRequest(
            config,
            NodeServerRequestFixture.make('/', 'GET', { host: 'a:99999' }),
            response.asServerResponse(),
        );

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(400);
        expect(response.ended).toBe(true);
    });

    it('sends no answer where the client breaks off', async () => {
        vi.spyOn(App, 'readBody').mockRejectedValue(new HttpRequestIncompleteBodyException('The client broke off'));
        const response = new NodeServerResponseFixture();

        const request = await App.receiveRequest(config, NodeServerRequestFixture.make(), response.asServerResponse());

        expect(request).toBeUndefined();
        expect(response.statusCode).toBe(0);
        expect(response.ended).toBe(false);
    });

    it('throws an error that is not about the request', async () => {
        const error = new Error('Failure');
        vi.spyOn(App, 'readBody').mockRejectedValue(error);

        await expect(
            App.receiveRequest(
                config,
                NodeServerRequestFixture.make(),
                new NodeServerResponseFixture().asServerResponse(),
            ),
        ).rejects.toThrow(error);
    });
});
