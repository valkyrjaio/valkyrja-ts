/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpComponentProviderContract } from '../../../../../../src/Valkyrja/Application/Provider/Contract/HttpComponentProviderContract.ts';
import { CliRoutingCliRouteProvider } from '../../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingCliRouteProvider.ts';
import { CliRoutingComponentProvider } from '../../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingComponentProvider.ts';
import { CliRoutingServiceProvider } from '../../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingServiceProvider.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('CliRoutingComponentProvider', () => {
    const provider = new CliRoutingComponentProvider();

    it('wires the routing service and route providers', () => {
        expect(provider.getContainerProviders(app)[0]).toBeInstanceOf(CliRoutingServiceProvider);
        expect(provider.getCliProviders(app)[0]).toBeInstanceOf(CliRoutingCliRouteProvider);
    });

    it('returns no component, or event providers, and no Http routes', () => {
        expect(provider.getComponentProviders(app)).toHaveLength(0);
        expect(provider.getEventProviders(app)).toHaveLength(0);
        expect(HttpComponentProviderContract.instanceOf(provider)).toBe(false);
    });
});
