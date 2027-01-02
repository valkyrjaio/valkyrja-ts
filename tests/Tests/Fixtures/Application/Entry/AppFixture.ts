/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { App } from '../../../../../src/Valkyrja/Application/Entry/Abstract/App.ts';
import { ValkyrjaFixture } from '../Kernel/ValkyrjaFixture.ts';

import type { ConfigContract } from '../../../../../src/Valkyrja/Application/Data/Contract/ConfigContract.ts';
import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';

export class AppFixture extends App {
    static getApplication(container: ContainerContract, config: ConfigContract): ValkyrjaFixture {
        return new ValkyrjaFixture(container, config);
    }
}
