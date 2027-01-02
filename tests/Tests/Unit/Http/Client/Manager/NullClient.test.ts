/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { EmptyResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/EmptyResponse.ts';
import { NullClient } from '../../../../../../src/Valkyrja/Http/Client/Manager/NullClient.ts';
import { requestMethodFrom } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { Request } from '../../../../../../src/Valkyrja/Http/Message/Request/Request.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { RequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/RequestContract.ts';

describe('NullClient', () => {
    it('returns an empty response for any request', () => {
        expect(new NullClient().sendRequest({} as RequestContract)).toBeInstanceOf(EmptyResponse);
    });

    it.for(VectorLoaderFixture.provide('http.client.manager.null-client.send-request'))(
        'send-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { method, uri } = input as { method: string; uri: string };
                const request = new Request(UriFactory.fromString(uri), requestMethodFrom(method));

                return { status: new NullClient().sendRequest(request).getStatusCode() };
            });
        },
    );
});
