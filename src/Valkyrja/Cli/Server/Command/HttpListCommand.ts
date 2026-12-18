/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Http } from '../../../Application/Entry/Http.ts';
import { ExitCode } from '../../Interaction/Enum/ExitCode.ts';
import { TextColor } from '../../Interaction/Enum/TextColor.ts';
import { TextColorFormat } from '../../Interaction/Format/TextColorFormat.ts';
import { Formatter } from '../../Interaction/Formatter/Formatter.ts';
import { HighlightedTextFormatter } from '../../Interaction/Formatter/HighlightedTextFormatter.ts';
import { Banner } from '../../Interaction/Message/Banner.ts';
import { ErrorMessage } from '../../Interaction/Message/ErrorMessage.ts';
import { Header } from '../../Interaction/Message/Header.ts';
import { Message } from '../../Interaction/Message/Message.ts';
import { NewLine } from '../../Interaction/Message/NewLine.ts';
import { RequestMethod } from '../../../Http/Message/Enum/RequestMethod.ts';
import { HttpRoutingServiceId } from '../../../Http/Routing/Constant/HttpRoutingServiceId.ts';

import type { CliConfigContract } from '../../../Application/Data/Contract/CliConfigContract.ts';
import type { CliHttpConfigContract } from '../../../Application/Data/Contract/CliHttpConfigContract.ts';
import type { HttpConfigContract } from '../../../Application/Data/Contract/HttpConfigContract.ts';
import type { HttpApplicationContract } from '../../../Application/Kernel/Contract/HttpApplicationContract.ts';
import type { MessageContract } from '../../Interaction/Message/Contract/MessageContract.ts';
import type { OutputContract } from '../../Interaction/Output/Contract/OutputContract.ts';
import type { OutputFactoryContract } from '../../Interaction/Output/Factory/Contract/OutputFactoryContract.ts';
import type { RouteContract as CliRouteContract } from '../../Routing/Data/Contract/RouteContract.ts';
import type { RouteCollectionContract } from '../../../Http/Routing/Collection/Contract/RouteCollectionContract.ts';
import type { DynamicRouteContract } from '../../../Http/Routing/Data/Contract/DynamicRouteContract.ts';
import type { RouteContract } from '../../../Http/Routing/Data/Contract/RouteContract.ts';

export class HttpListCommand {
    constructor(
        protected config: CliConfigContract,
        protected cliRoute: CliRouteContract,
        protected outputFactory: OutputFactoryContract,
        protected cliHttpConfig: CliHttpConfigContract | null,
    ) {}

    static help(): MessageContract {
        return new Message('A command to list all the routes present within the Http component.');
    }

    run(): OutputContract {
        if (this.cliHttpConfig === null) {
            return this.outputFactory
                .createOutput()
                .withExitCode(ExitCode.ERROR)
                .withAddedMessages(new Banner(new ErrorMessage('Http is not configured')));
        }

        const app = this.getHttpApplication(this.cliHttpConfig.httpConfig);
        const collection = app
            .getContainer()
            .getSingleton<RouteCollectionContract>(HttpRoutingServiceId.RouteCollectionContract);
        const routes = Object.values(collection.getAll(RequestMethod.ANY));

        if (routes.length === 0) {
            return this.outputFactory
                .createOutput()
                .withExitCode(ExitCode.ERROR)
                .withAddedMessages(new Banner(new ErrorMessage('No routes were found')));
        }

        routes.sort((a, b) => a.getPath().localeCompare(b.getPath()));

        let output = this.outputFactory
            .createOutput()
            .withMessages(new Header(this.config.namespace, this.config.version, this.cliRoute))
            .withAddedMessages(new NewLine(), new Message('Routes:', new HighlightedTextFormatter()), new NewLine());

        for (const route of routes) {
            output = output.withAddedMessages(
                new Message('  '),
                new Message(route.getPath(), new Formatter(new TextColorFormat(TextColor.MAGENTA))),
                new NewLine(),
                new Message('    - '),
                new Message('Name: '),
                new Message(route.getName(), new HighlightedTextFormatter()),
                new NewLine(),
            );

            output = this.addDynamicRouteMessages(output, route);
        }

        return output.withAddedMessages(new NewLine());
    }

    protected getHttpApplication(httpConfig: HttpConfigContract): HttpApplicationContract {
        return Http.app(httpConfig);
    }

    protected addDynamicRouteMessages(output: OutputContract, route: RouteContract): OutputContract {
        if (!('getRegex' in route)) {
            return output;
        }

        const regex = (route as DynamicRouteContract).getRegex();

        if (regex === '') {
            return output;
        }

        return output.withAddedMessages(
            new Message('    - '),
            new Message('Regex: '),
            new Message(regex, new HighlightedTextFormatter()),
            new NewLine(),
        );
    }
}
