/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/CliComponentProviderContract.ts';
import { HttpComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/HttpComponentProviderContract.ts';
import { HttpServerComponentProvider } from '../../../../../../src/Valkyrja/Http/Server/Provider/HttpServerComponentProvider.ts';
import { HttpServerServiceProvider } from '../../../../../../src/Valkyrja/Http/Server/Provider/HttpServerServiceProvider.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('HttpServerComponentProvider', () => {
    const provider = new HttpServerComponentProvider();

    it('wires the server service provider', () => {
        expect(provider.getContainerProviders(app)[0]).toBeInstanceOf(HttpServerServiceProvider);
    });

    it('returns no component, event, or protocol providers', () => {
        expect(provider.getComponentProviders(app)).toHaveLength(0);
        expect(provider.getEventProviders(app)).toHaveLength(0);
        expect(CliComponentProviderContract.instanceOf(provider)).toBe(false);
        expect(HttpComponentProviderContract.instanceOf(provider)).toBe(false);
    });
});
