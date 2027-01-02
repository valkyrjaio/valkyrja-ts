/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CliApplicationServiceId } from '../../../../../../src/Valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';
import { CliInteractionServiceId } from '../../../../../../src/Valkyrja/Cli/Interaction/Constant/CliInteractionServiceId.ts';
import { Input } from '../../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { OutputFactory } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Factory/OutputFactory.ts';
import { CliMiddlewareServiceId } from '../../../../../../src/Valkyrja/Cli/Middleware/Constant/CliMiddlewareServiceId.ts';
import { Route as CliRouteAttribute } from '../../../../../../src/Valkyrja/Cli/Routing/Attribute/Route.ts';
import { Handler } from '../../../../../../src/Valkyrja/Cli/Routing/Attribute/Route/Handler.ts';
import { Caster } from '../../../../../../src/Valkyrja/Cli/Routing/Caster/Caster.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Cli/Routing/Collection/RouteCollection.ts';
import { AttributeRouteCollector } from '../../../../../../src/Valkyrja/Cli/Routing/Collector/AttributeRouteCollector.ts';
import { CliRoutingServiceId } from '../../../../../../src/Valkyrja/Cli/Routing/Constant/CliRoutingServiceId.ts';
import { CliRoutingData } from '../../../../../../src/Valkyrja/Cli/Routing/Data/CliRoutingData.ts';
import { Route } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Route.ts';
import { Router } from '../../../../../../src/Valkyrja/Cli/Routing/Dispatcher/Router.ts';
import { RouteMatchedHandler } from '../../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { RouteNotMatchedHandler } from '../../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteNotMatchedHandler.ts';
import { RouteDispatchedHandler } from '../../../../../../src/Valkyrja/Cli/Routing/Middleware/Handler/RouteDispatchedHandler.ts';
import { CliRoutingServiceProvider } from '../../../../../../src/Valkyrja/Cli/Routing/Provider/CliRoutingServiceProvider.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { attachMetadata, methodDecoratorContext } from '../../../../Fixtures/Attribute/DecoratorContextFixture.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Cli/Application/Kernel/Contract/ApplicationContract.ts';
import type { OutputContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

const handler = (): OutputContract => new OutputFactory().createOutput();

class TestCommand {
    static testHandler(): OutputContract {
        return new OutputFactory().createOutput();
    }
}

const testCommandMetadata = {} as DecoratorMetadataObject;
CliRouteAttribute({ name: 'test', description: 'Test command' })(
    undefined,
    methodDecoratorContext('run', testCommandMetadata),
);
Handler([() => TestCommand, 'testHandler'])(undefined, methodDecoratorContext('run', testCommandMetadata));
attachMetadata(TestCommand, testCommandMetadata);

function appWith(
    debugMode: boolean,
    routes: Route[] = [],
    controllers: Array<new (...args: unknown[]) => unknown> = [],
): ApplicationContract {
    return {
        getDebugMode: () => debugMode,
        getCliProviders: () => [{ getControllerClasses: () => controllers, getRoutes: () => routes }],
    } as unknown as ApplicationContract;
}

describe('CliRoutingServiceProvider', () => {
    it('publishes the router, collection, collector, data, caster, and route stage handler ids', () => {
        const publishers = new CliRoutingServiceProvider().publishers();

        expect(CliRoutingServiceId.RouterContract in publishers).toBe(true);
        expect(CliRoutingServiceId.RouteCollectionContract in publishers).toBe(true);
        expect(CliRoutingServiceId.RouteCollectorContract in publishers).toBe(true);
        expect(CliRoutingServiceId.CliRoutingData in publishers).toBe(true);
        expect(CliRoutingServiceId.CasterContract in publishers).toBe(true);
        expect(CliRoutingServiceId.RouteMatchedHandlerContract in publishers).toBe(true);
        expect(CliRoutingServiceId.RouteNotMatchedHandlerContract in publishers).toBe(true);
        expect(CliRoutingServiceId.RouteDispatchedHandlerContract in publishers).toBe(true);
    });

    it('publishCaster registers the caster', () => {
        const container = new Container();

        CliRoutingServiceProvider.publishCaster(container);

        expect(container.getSingleton(CliRoutingServiceId.CasterContract)).toBeInstanceOf(Caster);
    });

    it('publishAttributeRouteCollector registers the attribute collector', () => {
        const container = new Container();

        CliRoutingServiceProvider.publishAttributeRouteCollector(container);

        expect(container.getSingleton(CliRoutingServiceId.RouteCollectorContract)).toBeInstanceOf(
            AttributeRouteCollector,
        );
    });

    it('publishData collects decorator commands from controller classes', () => {
        const container = new Container();
        container.setSingleton(CliRoutingServiceId.RouteCollectionContract, new RouteCollection());
        container.setSingleton(CliApplicationServiceId.ApplicationContract, appWith(true, [], [TestCommand]));
        container.setSingleton(CliRoutingServiceId.RouteCollectorContract, new AttributeRouteCollector());

        CliRoutingServiceProvider.publishData(container);

        const data = container.getSingleton<CliRoutingData>(CliRoutingServiceId.CliRoutingData);
        expect(Object.keys(data.routes)).toContain('test');
    });

    it('publishRouter wires a Router from its dependencies', () => {
        const container = new Container();
        container.setSingleton(CliRoutingServiceId.RouteCollectionContract, new RouteCollection());
        container.setSingleton(CliInteractionServiceId.OutputFactoryContract, new OutputFactory());
        for (const id of [
            CliMiddlewareServiceId.ThrowableCaughtHandlerContract,
            CliRoutingServiceId.RouteMatchedHandlerContract,
            CliRoutingServiceId.RouteNotMatchedHandlerContract,
            CliRoutingServiceId.RouteDispatchedHandlerContract,
            CliMiddlewareServiceId.ProcessExitingHandlerContract,
        ]) {
            container.setSingleton(id, {});
        }

        CliRoutingServiceProvider.publishRouter(container);

        expect(container.getSingleton(CliRoutingServiceId.RouterContract)).toBeInstanceOf(Router);
    });

    it('publishData collects routes from the application providers', () => {
        const container = new Container();
        container.setSingleton(CliRoutingServiceId.RouteCollectionContract, new RouteCollection());
        container.setSingleton(
            CliApplicationServiceId.ApplicationContract,
            appWith(false, [new Route('build', 'd', handler)]),
        );

        CliRoutingServiceProvider.publishData(container);

        const data = container.getSingleton<CliRoutingData>(CliRoutingServiceId.CliRoutingData);
        expect(Object.keys(data.routes)).toContain('build');
    });

    it('publishRouteCollection rebuilds data in debug mode', () => {
        const container = new Container();
        container.setSingleton(
            CliApplicationServiceId.ApplicationContract,
            appWith(true, [new Route('build', 'd', handler)]),
        );

        CliRoutingServiceProvider.publishRouteCollection(container);

        const collection = container.getSingleton<RouteCollection>(CliRoutingServiceId.RouteCollectionContract);
        expect(collection.has('build')).toBe(true);
    });

    it('publishRouteCollection loads precompiled data outside debug mode', () => {
        const container = new Container();
        container.setSingleton(CliApplicationServiceId.ApplicationContract, appWith(false));
        container.setSingleton(
            CliRoutingServiceId.CliRoutingData,
            new CliRoutingData({ cached: () => new Route('cached', 'd', handler) }),
        );

        CliRoutingServiceProvider.publishRouteCollection(container);

        const collection = container.getSingleton<RouteCollection>(CliRoutingServiceId.RouteCollectionContract);
        expect(collection.has('cached')).toBe(true);
    });

    it.each([
        [
            CliRoutingServiceProvider.publishRouteMatchedHandler,
            CliRoutingServiceId.RouteMatchedHandlerContract,
            RouteMatchedHandler,
        ],
        [
            CliRoutingServiceProvider.publishRouteNotMatchedHandler,
            CliRoutingServiceId.RouteNotMatchedHandlerContract,
            RouteNotMatchedHandler,
        ],
        [
            CliRoutingServiceProvider.publishRouteDispatchedHandler,
            CliRoutingServiceId.RouteDispatchedHandlerContract,
            RouteDispatchedHandler,
        ],
    ])('registers the route stage handler singleton', (publish, id, handlerClass) => {
        const container = new Container();
        container.setSingleton(CliApplicationServiceId.CliConfigContract, {
            routeMatchedMiddleware: [],
            routeNotMatchedMiddleware: [],
            routeDispatchedMiddleware: [],
        });

        publish(container);

        expect(container.getSingleton(id)).toBeInstanceOf(handlerClass);
    });

    it('gives each route stage handler its own middleware from the config', () => {
        const calls: string[] = [];
        const container = new Container();
        container.setSingleton(CliApplicationServiceId.CliConfigContract, {
            routeMatchedMiddleware: ['matched'],
            routeNotMatchedMiddleware: ['not-matched'],
            routeDispatchedMiddleware: ['dispatched'],
        });
        container.setSingleton('matched', { routeMatched: () => calls.push('matched') });
        container.setSingleton('not-matched', { routeNotMatched: () => calls.push('not-matched') });
        container.setSingleton('dispatched', { routeDispatched: () => calls.push('dispatched') });

        CliRoutingServiceProvider.publishRouteMatchedHandler(container);
        CliRoutingServiceProvider.publishRouteNotMatchedHandler(container);
        CliRoutingServiceProvider.publishRouteDispatchedHandler(container);

        const input = new Input();
        const output = new OutputFactory().createOutput();
        const route = new Route('build', 'd', handler);

        container
            .getSingleton<RouteMatchedHandler>(CliRoutingServiceId.RouteMatchedHandlerContract)
            .routeMatched(input, route);
        container
            .getSingleton<RouteNotMatchedHandler>(CliRoutingServiceId.RouteNotMatchedHandlerContract)
            .routeNotMatched(input, output);
        container
            .getSingleton<RouteDispatchedHandler>(CliRoutingServiceId.RouteDispatchedHandlerContract)
            .routeDispatched(input, output, route);

        expect(calls).toStrictEqual(['matched', 'not-matched', 'dispatched']);
    });
});
