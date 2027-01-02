/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

import { Config } from '../../../../../src/Valkyrja/Application/Data/Config.ts';
import { FrameworkProviderFixture } from './FrameworkProviderFixture.ts';
import { ProviderTreeFixture } from './ProviderTreeFixture.ts';

import type { ApplicationContract } from '../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ConfigVectorInputContract } from './Contract/ConfigVectorInputContract.ts';

/**
 * Builds the shared config from the settings of a shared case.
 */
export class ConfigVectorFixture {
    readonly config: Config;

    /**
     * The application that each callback received, in order.
     */
    readonly received: ApplicationContract[] = [];

    private readonly tree: ProviderTreeFixture | undefined;

    /**
     * @param input     The settings. A setting that the input leaves out keeps the default of the config
     * @param callbacks The callbacks, in place of the recording ones that the input counts
     */
    constructor(input: ConfigVectorInputContract, callbacks?: ((app: ApplicationContract) => void)[]) {
        this.tree = input.tree === undefined ? undefined : new ProviderTreeFixture(input.tree);
        this.config = new Config(
            input.namespace,
            input.dir,
            input.version,
            input.environment,
            input.debugMode,
            input.timezone,
            input.key,
            input.dataPath,
            input.dataNamespace,
            this.makeProviders(input.providers),
            callbacks ?? this.makeCallbacks(input.callbacks),
        );
    }

    /**
     * Get the id of each provider, in order.
     */
    idsOf(providers: object[]): string[] {
        return this.tree?.idsOf(providers) ?? FrameworkProviderFixture.namesOf(providers);
    }

    /**
     * Record one call of a callback.
     */
    record(app: ApplicationContract): void {
        this.received.push(app);
    }

    private makeProviders(ids: string[] | undefined): Config['providers'] | undefined {
        if (ids === undefined || ids.length === 0) {
            return ids as [] | undefined;
        }

        if (this.tree === undefined) {
            throw new VectorDefectException('The case names providers, and no tree defines them');
        }

        return this.tree.make(ids);
    }

    private makeCallbacks(count: number | undefined): Config['callbacks'] | undefined {
        if (count === undefined) {
            return undefined;
        }

        return Array.from({ length: count }, () => (app: ApplicationContract): void => {
            this.record(app);
        });
    }
}
