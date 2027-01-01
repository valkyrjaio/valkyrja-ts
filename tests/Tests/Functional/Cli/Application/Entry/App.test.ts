/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationServiceId } from '../../../../../../src/Valkyrja/Application/Constant/ApplicationServiceId.ts';
import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { CliConfig } from '../../../../../../src/Valkyrja/Cli/Application/Data/CliConfig.ts';
import { Directory } from '../../../../../../src/Valkyrja/Application/Directory/Directory.ts';
import { App } from '../../../../../../src/Valkyrja/Cli/Application/Entry/App.ts';
import { ContainerServiceId } from '../../../../../../src/Valkyrja/Container/Constant/ContainerServiceId.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';

// Note: the PHP functional Cli test also drives attribute-routed commands via Cli::run() with
// an Env and Exiter; TS has no attributes/Env/Exiter, so route-running is a documented gap.
// This covers booting a CLI application and the services bootstrapped into its container.
describe('App (functional)', () => {
    it('boots a CLI application and registers the core services', () => {
        App.directory(Directory.basePath);

        const app = App.app(new CliConfig());
        const container = app.getContainer();

        expect(container).toBeInstanceOf(Container);
        expect(container.has(CliApplicationServiceId.CliConfigContract)).toBe(true);
        expect(container.has(ApplicationServiceId.Config)).toBe(true);
        expect(container.has(ContainerServiceId.Contract)).toBe(true);
        expect(container.getSingleton(ApplicationServiceId.ApplicationContract)).toBe(app);
        expect(container.getSingleton(CliApplicationServiceId.ApplicationContract)).toBe(app);
        expect(app.getEnvironment()).toBe('production');
    });
});
