/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationComponentProvider } from '../../../Application/Provider/ApplicationComponentProvider.ts';
import { HttpMessageComponentProvider } from '../../Message/Provider/HttpMessageComponentProvider.ts';
import { HttpMiddlewareComponentProvider } from '../../Middleware/Provider/HttpMiddlewareComponentProvider.ts';
import { HttpRoutingComponentProvider } from '../../Routing/Provider/HttpRoutingComponentProvider.ts';
import { HttpServerComponentProvider } from '../../Server/Provider/HttpServerComponentProvider.ts';

import type { ApplicationContract } from '../../../Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract } from '../../../Application/Provider/Contract/ComponentProviderContract.ts';
import type { CliRouteProviderContract } from '../../../Cli/Routing/Provider/Contract/CliRouteProviderContract.ts';
import type { ServiceProviderContract } from '../../../Container/Provider/Contract/ServiceProviderContract.ts';
import type { ListenerProviderContract } from '../../../Event/Provider/Contract/ListenerProviderContract.ts';
import type { HttpRouteProviderContract } from '../../Routing/Provider/Contract/HttpRouteProviderContract.ts';

export class HttpApplicationComponentProvider implements ComponentProviderContract {
    getComponentProviders(_app: ApplicationContract): ComponentProviderContract[] {
        return [
            new ApplicationComponentProvider(),
            new HttpMessageComponentProvider(),
            new HttpMiddlewareComponentProvider(),
            new HttpRoutingComponentProvider(),
            new HttpServerComponentProvider(),
        ];
    }

    getContainerProviders(_app: ApplicationContract): ServiceProviderContract[] {
        return [];
    }

    getEventProviders(_app: ApplicationContract): ListenerProviderContract[] {
        return [];
    }

    getCliProviders(_app: ApplicationContract): CliRouteProviderContract[] {
        return [];
    }

    getHttpProviders(_app: ApplicationContract): HttpRouteProviderContract[] {
        return [];
    }
}
