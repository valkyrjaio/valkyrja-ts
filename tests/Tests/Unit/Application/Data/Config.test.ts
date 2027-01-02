/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ApplicationInfo } from '../../../../../src/Valkyrja/Application/Constant/ApplicationInfo.ts';
import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { ApplicationComponentProvider } from '../../../../../src/Valkyrja/Application/Provider/ApplicationComponentProvider.ts';
import { ConfigVectorFixture } from '../../../Fixtures/Application/Vector/ConfigVectorFixture.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ConfigVectorInputContract } from '../../../Fixtures/Application/Vector/Contract/ConfigVectorInputContract.ts';

describe('Config', () => {
    it('has the expected defaults', () => {
        const data = new Config();

        expect(data.environment).toBe('production');
        expect(data.version).toBe(ApplicationInfo.VERSION);
        expect(data.debugMode).toBe(false);
        expect(data.providers.length).toBeGreaterThan(0);
        expect(data.providers[0]).toBeInstanceOf(ApplicationComponentProvider);
        expect(data.timezone).toBe('UTC');
        expect(data.key).toBe('');
    });

    it('writes the generated data below the provider directory of the application', () => {
        const config = new Config();

        expect(config.dataPath).toBe('App/Provider/Data');
        expect(config.dataNamespace).toBe('App/Provider/Data');
    });

    it.for(VectorLoaderFixture.provide('application.data.config.construct'))(
        'application.data.config.construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const fixture = new ConfigVectorFixture(input as ConfigVectorInputContract);
                const config = fixture.config;

                return {
                    namespace: config.namespace,
                    dir: config.dir,
                    version: config.version,
                    versionIsFrameworkVersion: config.version === ApplicationInfo.VERSION,
                    environment: config.environment,
                    debugMode: config.debugMode,
                    timezone: config.timezone,
                    key: config.key,
                    keyIsSet: config.key !== '',
                    dataPath: config.dataPath,
                    dataNamespace: config.dataNamespace,
                    providers: fixture.idsOf(config.providers),
                    callbacks: config.callbacks.length,
                };
            });
        },
    );
});
