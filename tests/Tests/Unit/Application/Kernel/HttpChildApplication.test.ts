/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { HttpApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/HttpApplicationContract.ts';
import { HttpChildApplication } from '../../../../../src/Valkyrja/Application/Kernel/HttpChildApplication.ts';
import { HttpValkyrja } from '../../../../../src/Valkyrja/Application/Kernel/HttpValkyrja.ts';
import { ContainerData } from '../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

describe('HttpChildApplication', () => {
    const parentContainer = new Container();
    const parent = new HttpValkyrja(parentContainer, new Config());
    const childContainer = new ChildContainer(parentContainer, new ContainerData());
    const child = new HttpChildApplication(parent, childContainer);

    it('implements HttpApplicationContract', () => {
        expect(HttpApplicationContract.instanceOf(child)).toBe(true);
    });

    it('getContainer returns the child container', () => {
        expect(child.getContainer()).toBe(childContainer);
    });

    it('getHttpProviders delegates to the parent', () => {
        const value = parent.getHttpProviders();
        const spy = vi.spyOn(parent, 'getHttpProviders').mockReturnValue(value);

        expect(child.getHttpProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });
});
