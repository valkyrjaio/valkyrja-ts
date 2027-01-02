/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { EmptyResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/EmptyResponse.ts';
import { RequestMethod, requestMethodFrom } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { LogClient } from '../../../../../../src/Valkyrja/Http/Client/Manager/LogClient.ts';
import { Request } from '../../../../../../src/Valkyrja/Http/Message/Request/Request.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { RequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/RequestContract.ts';
import type { LoggerContract } from '../../../../../../src/Valkyrja/Log/Logger/Contract/LoggerContract.ts';

describe('LogClient', () => {
    it('logs the request and returns an empty response', () => {
        const logger = { info: vi.fn() } as unknown as LoggerContract;
        const request = {
            getMethod: () => RequestMethod.GET,
            getUri: () => ({ toString: () => 'http://example.com' }),
        } as unknown as RequestContract;

        const response = new LogClient(logger).sendRequest(request);

        expect(logger.info).toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining('request: GET, uri http://example.com, options '),
        );
        expect(response).toBeInstanceOf(EmptyResponse);
    });

    it.for(VectorLoaderFixture.provide('http.client.manager.log-client.send-request'))(
        'send-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { method, uri } = input as { method: string; uri: string };
                const info = vi.fn();
                const client = new LogClient({ info } as unknown as LoggerContract);
                const response = client.sendRequest(new Request(UriFactory.fromString(uri), requestMethodFrom(method)));

                return { status: response.getStatusCode(), logged: info.mock.calls.length };
            });
        },
    );
});
