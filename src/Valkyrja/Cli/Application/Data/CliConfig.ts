/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationInfo } from '../../../Application/Constant/ApplicationInfo.ts';
import { CliApplicationComponentProvider } from '../Provider/CliApplicationComponentProvider.ts';
import { CliServerServiceId } from '../../Server/Constant/CliServerServiceId.ts';
import { CliCommandName } from '../../Server/Constant/CommandName.ts';

import type { ApplicationContract } from '../../../Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract } from '../../../Application/Provider/Contract/ComponentProviderContract.ts';
import type { CliConfigContract } from './Contract/CliConfigContract.ts';

export class CliConfig implements CliConfigContract {
    constructor(
        public readonly namespace: string = 'App',
        public readonly dir: string = process.cwd(),
        public readonly version: string = ApplicationInfo.VERSION,
        public readonly environment: string = 'production',
        public readonly debugMode: boolean = false,
        public readonly timezone: string = 'UTC',
        public readonly key: string = '',
        public readonly dataPath: string = 'App/Provider/Data',
        public readonly dataNamespace: string = 'App/Provider/Data',
        public readonly applicationName: string = 'valkyrja',
        public readonly defaultCommandName: string = CliCommandName.LIST,
        public readonly providers: ComponentProviderContract[] = [new CliApplicationComponentProvider()],
        public readonly callbacks: ((app: ApplicationContract) => void)[] = [],
        public readonly inputReceivedMiddleware: string[] = [
            CliServerServiceId.CheckForHelpOptionsMiddleware,
            CliServerServiceId.CheckForVersionOptionsMiddleware,
            CliServerServiceId.CheckGlobalInteractionOptionsMiddleware,
        ],
        public readonly routeMatchedMiddleware: string[] = [],
        public readonly routeNotMatchedMiddleware: string[] = [CliServerServiceId.CheckCommandForTypoMiddleware],
        public readonly routeDispatchedMiddleware: string[] = [],
        public readonly throwableCaughtMiddleware: string[] = [
            CliServerServiceId.LogThrowableCaughtMiddleware,
            CliServerServiceId.OutputThrowableCaughtMiddleware,
        ],
        public readonly processExitingMiddleware: string[] = [],
    ) {}
}
