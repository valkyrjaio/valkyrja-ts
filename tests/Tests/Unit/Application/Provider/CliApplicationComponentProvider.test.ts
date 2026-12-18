/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/CliComponentProviderContract.ts';
import { HttpComponentProviderContract } from '../../../../../src/Valkyrja/Application/Provider/Contract/HttpComponentProviderContract.ts';
import { ApplicationComponentProvider } from '../../../../../src/Valkyrja/Application/Provider/ApplicationComponentProvider.ts';
import { CliApplicationComponentProvider } from '../../../../../src/Valkyrja/Application/Provider/CliApplicationComponentProvider.ts';
import { CliInteractionComponentProvider } from '../../../../../src/Valkyrja/Cli/Interaction/Provider/CliInteractionComponentProvider.ts';
import { CliMiddlewareComponentProvider } from '../../../../../src/Valkyrja/Cli/Middleware/Provider/CliMiddlewareComponentProvider.ts';
import { CliRoutingComponentProvider } from '../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingComponentProvider.ts';
import { CliServerComponentProvider } from '../../../../../src/Valkyrja/Cli/Server/Provider/CliServerComponentProvider.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('CliApplicationComponentProvider', () => {
    it('getComponentProviders returns the CLI component providers', () => {
        const providers = new CliApplicationComponentProvider().getComponentProviders(app);

        expect(providers).toHaveLength(5);
        expect(providers[0]).toBeInstanceOf(ApplicationComponentProvider);
        expect(providers[1]).toBeInstanceOf(CliInteractionComponentProvider);
        expect(providers[2]).toBeInstanceOf(CliMiddlewareComponentProvider);
        expect(providers[3]).toBeInstanceOf(CliRoutingComponentProvider);
        expect(providers[4]).toBeInstanceOf(CliServerComponentProvider);
    });

    it('getContainerProviders is empty', () => {
        expect(new CliApplicationComponentProvider().getContainerProviders(app)).toHaveLength(0);
    });

    it('getEventProviders is empty', () => {
        expect(new CliApplicationComponentProvider().getEventProviders(app)).toHaveLength(0);
    });

    it('does not implement CliComponentProviderContract', () => {
        expect(CliComponentProviderContract.instanceOf(new CliApplicationComponentProvider())).toBe(false);
    });

    it('does not implement HttpComponentProviderContract', () => {
        expect(HttpComponentProviderContract.instanceOf(new CliApplicationComponentProvider())).toBe(false);
    });
});
