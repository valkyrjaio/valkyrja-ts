/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { App as AbstractApp } from '../../../Application/Entry/Abstract/App.ts';
import { CliApplicationServiceId } from '../Constant/CliApplicationServiceId.ts';
import { CliConfigContract } from '../Data/Contract/CliConfigContract.ts';
import { ApplicationContract as CliApplicationContract } from '../Kernel/Contract/ApplicationContract.ts';
import { Valkyrja } from '../Kernel/Valkyrja.ts';
import { InputFactory } from '../../Interaction/Input/Factory/InputFactory.ts';
import { CliServerServiceId } from '../../Server/Constant/CliServerServiceId.ts';

import type { ConfigContract } from '../../../Application/Data/Contract/ConfigContract.ts';
import type { ApplicationContract } from '../../../Application/Kernel/Contract/ApplicationContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { InputContract } from '../../Interaction/Input/Contract/InputContract.ts';
import type { InputHandlerContract } from '../../Server/Handler/Contract/InputHandlerContract.ts';

export class App extends AbstractApp {
    static getApplication(container: ContainerContract, config: ConfigContract): CliApplicationContract {
        return new Valkyrja(container, config);
    }

    static override bindConfig(config: ConfigContract, container: ContainerContract): void {
        super.bindConfig(config, container);

        if (CliConfigContract.instanceOf(config)) {
            container.setSingleton(CliApplicationServiceId.CliConfigContract, config);
        }
    }

    static override bindApplication(app: ApplicationContract, container: ContainerContract): void {
        super.bindApplication(app, container);

        if (CliApplicationContract.instanceOf(app)) {
            container.setSingleton(CliApplicationServiceId.ApplicationContract, app);
        }
    }

    static run(config: CliConfigContract): void {
        const app = this.start(config);
        const container = app.getContainer();

        this.bootstrapThrowableHandler(app, container);

        const handler = container.getSingleton<InputHandlerContract>(CliServerServiceId.InputHandlerContract);
        const input = this.getInput(config);

        handler.run(input);
    }

    static getInput(config: CliConfigContract): InputContract {
        // process.argv leads with the interpreter path, so drop it: the factory expects the vector
        // to start with the caller, followed by the command name and the rest of the args.
        return InputFactory.fromGlobals(process.argv.slice(1), config.applicationName, config.defaultCommandName);
    }
}
