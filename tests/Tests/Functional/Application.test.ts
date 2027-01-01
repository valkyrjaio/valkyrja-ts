/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { beforeEach, describe, expect, it } from 'vitest';

import { ApplicationInfo } from '../../../src/Valkyrja/Application/Constant/ApplicationInfo.ts';
import { Config } from '../../../src/Valkyrja/Application/Data/Config.ts';
import { Directory } from '../../../src/Valkyrja/Application/Directory/Directory.ts';
import { AppFixture } from '../Fixtures/Application/Entry/AppFixture.ts';
import { Container } from '../../../src/Valkyrja/Container/Manager/Container.ts';

import type { ApplicationContract } from '../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

describe('Application (functional)', () => {
    let app: ApplicationContract;
    let config: Config;

    beforeEach(() => {
        AppFixture.directory(Directory.basePath);
        config = new Config();
        app = AppFixture.app(config);
    });

    it('container returns the application container', () => {
        expect(app.getContainer()).toBeInstanceOf(Container);
    });

    it('version returns the framework version', () => {
        expect(app.getVersion()).toBe(ApplicationInfo.VERSION);
    });

    it('environment returns the config environment', () => {
        expect(app.getEnvironment()).toBe(config.environment);
    });

    it('debug mode returns the config debug mode', () => {
        expect(app.getDebugMode()).toBe(config.debugMode);
    });
});
