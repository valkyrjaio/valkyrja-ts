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
import { ContainerComponentProvider } from '../../../../../src/Valkyrja/Container/Provider/ContainerComponentProvider.ts';
import { ContainerServiceProvider } from '../../../../../src/Valkyrja/Container/Provider/ContainerServiceProvider.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const app = {} as unknown as ApplicationContract;

describe('ContainerComponentProvider', () => {
    it('getComponentProviders is empty', () => {
        expect(new ContainerComponentProvider().getComponentProviders(app)).toHaveLength(0);
    });

    it('getContainerProviders returns the container service provider', () => {
        const providers = new ContainerComponentProvider().getContainerProviders(app);

        expect(providers).toHaveLength(1);
        expect(providers[0]).toBeInstanceOf(ContainerServiceProvider);
    });

    it('getEventProviders is empty', () => {
        expect(new ContainerComponentProvider().getEventProviders(app)).toHaveLength(0);
    });

    it('does not implement CliComponentProviderContract', () => {
        expect(CliComponentProviderContract.instanceOf(new ContainerComponentProvider())).toBe(false);
    });

    it('does not implement HttpComponentProviderContract', () => {
        expect(HttpComponentProviderContract.instanceOf(new ContainerComponentProvider())).toBe(false);
    });
});
