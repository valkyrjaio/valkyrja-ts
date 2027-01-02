/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { RouteMatchedHandler } from '../Middleware/Handler/RouteMatchedHandler.ts';
import { RouteNotMatchedHandler } from '../Middleware/Handler/RouteNotMatchedHandler.ts';
import { RouteDispatchedHandler } from '../Middleware/Handler/RouteDispatchedHandler.ts';
import { CliApplicationServiceId } from '../../Application/Constant/CliApplicationServiceId.ts';
import type { CliConfigContract } from '../../Application/Data/Contract/CliConfigContract.ts';
import type { ApplicationContract } from '../../Application/Kernel/Contract/ApplicationContract.ts';
import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ServiceProviderContract } from '../../../Container/Provider/Contract/ServiceProviderContract.ts';
import { CliInteractionServiceId } from '../../Interaction/Constant/CliInteractionServiceId.ts';
import type { OutputFactoryContract } from '../../Interaction/Output/Factory/Contract/OutputFactoryContract.ts';
import { CliMiddlewareServiceId } from '../../Middleware/Constant/CliMiddlewareServiceId.ts';
import type { ProcessExitingHandlerContract } from '../../Middleware/Handler/Contract/ProcessExitingHandlerContract.ts';
import type { RouteDispatchedHandlerContract } from '../Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts';
import type { RouteMatchedHandlerContract } from '../Middleware/Handler/Contract/RouteMatchedHandlerContract.ts';
import type { RouteNotMatchedHandlerContract } from '../Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouteCollectionContract } from '../Collection/Contract/RouteCollectionContract.ts';
import { RouteCollection } from '../Collection/RouteCollection.ts';
import { AttributeRouteCollector } from '../Collector/AttributeRouteCollector.ts';
import type { RouteCollectorContract } from '../Collector/Contract/RouteCollectorContract.ts';
import type { RouteContract } from '../Data/Contract/RouteContract.ts';
import { CliRoutingServiceId } from '../Constant/CliRoutingServiceId.ts';
import { CliRoutingData } from '../Data/CliRoutingData.ts';
import { Caster } from '../Caster/Caster.ts';
import type { CasterContract } from '../Caster/Contract/CasterContract.ts';
import type { RouterContract } from '../Dispatcher/Contract/RouterContract.ts';
import { Router } from '../Dispatcher/Router.ts';

export class CliRoutingServiceProvider implements ServiceProviderContract {
    publishers(): Record<string, (container: ContainerContract) => void> {
        return {
            [CliRoutingServiceId.RouterContract]: CliRoutingServiceProvider.publishRouter,
            [CliRoutingServiceId.RouteCollectionContract]: CliRoutingServiceProvider.publishRouteCollection,
            [CliRoutingServiceId.RouteCollectorContract]: CliRoutingServiceProvider.publishAttributeRouteCollector,
            [CliRoutingServiceId.CasterContract]: CliRoutingServiceProvider.publishCaster,
            [CliRoutingServiceId.CliRoutingData]: CliRoutingServiceProvider.publishData,
            [CliRoutingServiceId.RouteMatchedHandlerContract]: CliRoutingServiceProvider.publishRouteMatchedHandler,
            [CliRoutingServiceId.RouteNotMatchedHandlerContract]:
                CliRoutingServiceProvider.publishRouteNotMatchedHandler,
            [CliRoutingServiceId.RouteDispatchedHandlerContract]:
                CliRoutingServiceProvider.publishRouteDispatchedHandler,
        };
    }

    static publishRouter(this: void, container: ContainerContract): void {
        container.setSingleton<RouterContract>(
            CliRoutingServiceId.RouterContract,
            new Router(
                container,
                container.getSingleton<RouteCollectionContract>(CliRoutingServiceId.RouteCollectionContract),
                container.getSingleton<OutputFactoryContract>(CliInteractionServiceId.OutputFactoryContract),
                container.getSingleton<ThrowableCaughtHandlerContract>(
                    CliMiddlewareServiceId.ThrowableCaughtHandlerContract,
                ),
                container.getSingleton<RouteMatchedHandlerContract>(CliRoutingServiceId.RouteMatchedHandlerContract),
                container.getSingleton<RouteNotMatchedHandlerContract>(
                    CliRoutingServiceId.RouteNotMatchedHandlerContract,
                ),
                container.getSingleton<RouteDispatchedHandlerContract>(
                    CliRoutingServiceId.RouteDispatchedHandlerContract,
                ),
                container.getSingleton<ProcessExitingHandlerContract>(
                    CliMiddlewareServiceId.ProcessExitingHandlerContract,
                ),
            ),
        );
    }

    static publishRouteCollection(this: void, container: ContainerContract): void {
        const collection = new RouteCollection();

        container.setSingleton<RouteCollectionContract>(CliRoutingServiceId.RouteCollectionContract, collection);

        const app = container.getSingleton<ApplicationContract>(CliApplicationServiceId.ApplicationContract);

        if (app.getDebugMode()) {
            CliRoutingServiceProvider.publishData(container);

            return;
        }

        const data = container.getSingleton<CliRoutingData>(CliRoutingServiceId.CliRoutingData);

        collection.setFromData(data);
    }

    static publishAttributeRouteCollector(this: void, container: ContainerContract): void {
        container.setSingleton<RouteCollectorContract>(
            CliRoutingServiceId.RouteCollectorContract,
            new AttributeRouteCollector(),
        );
    }

    static publishCaster(this: void, container: ContainerContract): void {
        container.setSingleton<CasterContract>(CliRoutingServiceId.CasterContract, new Caster(container));
    }

    static publishData(this: void, container: ContainerContract): void {
        const collection = container.getSingleton<RouteCollectionContract>(CliRoutingServiceId.RouteCollectionContract);
        const app = container.getSingleton<ApplicationContract>(CliApplicationServiceId.ApplicationContract);

        const controllers: Array<new (...args: unknown[]) => unknown> = [];
        const routes: RouteContract[] = [];

        for (const provider of app.getCliProviders()) {
            controllers.push(...provider.getControllerClasses());
            routes.push(...provider.getRoutes());
        }

        if (controllers.length > 0) {
            const collector = container.getSingleton<RouteCollectorContract>(
                CliRoutingServiceId.RouteCollectorContract,
            );

            collection.add(...collector.getRoutes(...controllers));
        }

        collection.add(...routes);

        container.setSingleton(CliRoutingServiceId.CliRoutingData, collection.getData());
    }

    static publishRouteMatchedHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new RouteMatchedHandler(container);

        container.setSingleton<RouteMatchedHandlerContract>(CliRoutingServiceId.RouteMatchedHandlerContract, handler);

        handler.add(...config.routeMatchedMiddleware);
    }

    static publishRouteNotMatchedHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new RouteNotMatchedHandler(container);

        container.setSingleton<RouteNotMatchedHandlerContract>(
            CliRoutingServiceId.RouteNotMatchedHandlerContract,
            handler,
        );

        handler.add(...config.routeNotMatchedMiddleware);
    }

    static publishRouteDispatchedHandler(this: void, container: ContainerContract): void {
        const config = container.getSingleton<CliConfigContract>(CliApplicationServiceId.CliConfigContract);

        const handler = new RouteDispatchedHandler(container);

        container.setSingleton<RouteDispatchedHandlerContract>(
            CliRoutingServiceId.RouteDispatchedHandlerContract,
            handler,
        );

        handler.add(...config.routeDispatchedMiddleware);
    }
}
