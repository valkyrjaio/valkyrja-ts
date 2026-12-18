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
import { ContainerComponentProvider } from '../../../../../src/Valkyrja/Container/Provider/ContainerComponentProvider.ts';
import { EventComponentProvider } from '../../../../../src/Valkyrja/Event/Provider/EventComponentProvider.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('ApplicationComponentProvider', () => {
    it('getComponentProviders returns the container and the event component providers', () => {
        const providers = new ApplicationComponentProvider().getComponentProviders(app);

        expect(providers).toHaveLength(2);
        expect(providers[0]).toBeInstanceOf(ContainerComponentProvider);
        expect(providers[1]).toBeInstanceOf(EventComponentProvider);
    });

    it('getContainerProviders is empty', () => {
        expect(new ApplicationComponentProvider().getContainerProviders(app)).toHaveLength(0);
    });

    it('getEventProviders is empty', () => {
        expect(new ApplicationComponentProvider().getEventProviders(app)).toHaveLength(0);
    });

    it('does not implement CliComponentProviderContract', () => {
        expect(CliComponentProviderContract.instanceOf(new ApplicationComponentProvider())).toBe(false);
    });

    it('does not implement HttpComponentProviderContract', () => {
        expect(HttpComponentProviderContract.instanceOf(new ApplicationComponentProvider())).toBe(false);
    });
});
