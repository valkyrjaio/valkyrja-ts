/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { beforeEach, describe, expect, it } from 'vitest';

import { ContainerData } from '../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ContainerCyclicAliasException } from '../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerCyclicAliasException.ts';
import { ContainerInvalidPublishCallbackException } from '../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerInvalidPublishCallbackException.ts';
import { ContainerInvalidReferenceException } from '../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerInvalidReferenceException.ts';

import { InvalidProviderFixture } from '../../../Fixtures/Container/Provider/InvalidProviderFixture.ts';
import { ProviderFixture } from '../../../Fixtures/Container/Provider/ProviderFixture.ts';
import { PublishingProviderFixture } from '../../../Fixtures/Container/Provider/PublishingProviderFixture.ts';
import { ServiceFixture } from '../../../Fixtures/Container/ServiceFixture.ts';
import { SingletonFixture } from '../../../Fixtures/Container/SingletonFixture.ts';
import { ContainerStepRunnerFixture } from '../../../Fixtures/Container/Vector/ContainerStepRunnerFixture.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

const SERVICE_ID = 'ServiceFixture';
const SINGLETON_ID = 'SingletonFixture';

describe('Container', () => {
    let container: Container;

    beforeEach(() => {
        container = new Container();
        ProviderFixture.publishCalled = false;
        ProviderFixture.publishSecondaryCalled = false;
    });

    it('bind registers a service that returns a new instance each time', () => {
        container.bind(SERVICE_ID, (c) => ServiceFixture.make(c));

        expect(container.has(SERVICE_ID)).toBe(true);
        expect(container.isService(SERVICE_ID)).toBe(true);
        expect(container.isPublished(SERVICE_ID)).toBe(true);
        expect(container.isAlias(SERVICE_ID)).toBe(false);
        expect(container.isSingleton(SERVICE_ID)).toBe(false);

        const service = container.get<ServiceFixture>(SERVICE_ID);
        expect(service).toBeInstanceOf(ServiceFixture);
        expect(container.get(SERVICE_ID)).not.toBe(service);
        expect(container.getService(SERVICE_ID)).not.toBe(service);
    });

    it('bindAlias resolves an alias to its bound service', () => {
        const alias = 'alias';
        container.bind(SERVICE_ID, (c) => ServiceFixture.make(c));
        container.bindAlias(alias, SERVICE_ID);

        expect(container.has(alias)).toBe(true);
        expect(container.isAlias(alias)).toBe(true);
        expect(container.isPublished(SERVICE_ID)).toBe(true);
        expect(container.isService(alias)).toBe(false);

        const service = container.get<ServiceFixture>(alias);
        expect(service).toBeInstanceOf(ServiceFixture);
        expect(container.get(alias)).not.toBe(service);
        expect(container.getAliased(alias)).toBeInstanceOf(ServiceFixture);
    });

    it('bindSingleton registers a service that returns the same instance each time', () => {
        container.bindSingleton(SINGLETON_ID, (c) => SingletonFixture.make(c));

        expect(container.has(SINGLETON_ID)).toBe(true);
        expect(container.isSingleton(SINGLETON_ID)).toBe(true);
        expect(container.isService(SINGLETON_ID)).toBe(true);
        expect(container.isPublished(SINGLETON_ID)).toBe(true);
        expect(container.isAlias(SINGLETON_ID)).toBe(false);

        const service = container.get<SingletonFixture>(SINGLETON_ID);
        expect(service).toBeInstanceOf(SingletonFixture);
        expect(container.get(SINGLETON_ID)).toBe(service);
        expect(container.getSingleton(SINGLETON_ID)).toBe(service);
    });

    it('throws when a singleton factory resolves to undefined', () => {
        container.bindSingleton(SINGLETON_ID, (() => undefined) as never);

        expect(() => container.getSingleton(SINGLETON_ID)).toThrow(ContainerInvalidReferenceException);
    });

    it('setSingleton registers an existing instance', () => {
        const instance = new SingletonFixture();
        container.setSingleton(SINGLETON_ID, instance);

        expect(container.isSingletonInstance(SINGLETON_ID)).toBe(true);
        expect(container.isPublished(SINGLETON_ID)).toBe(true);
        expect(container.getSingleton(SINGLETON_ID)).toBe(instance);
    });

    it('register marks a provider’s publishers as deferred', () => {
        container.register(new ProviderFixture());

        expect(container.has(ProviderFixture.PROVIDED_ID)).toBe(true);
        expect(container.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(true);
        expect(container.isDeferred(ProviderFixture.PROVIDED_SECONDARY_ID)).toBe(true);
    });

    it('register throws when a publisher is not callable, and names the id', () => {
        expect(() => {
            container.register(new InvalidProviderFixture());
        }).toThrow(ContainerInvalidPublishCallbackException);
        expect(() => {
            container.register(new InvalidProviderFixture());
        }).toThrow('InvalidId should have a valid callable');
    });

    it('publish runs a deferred callback and marks it published', () => {
        container.register(new ProviderFixture());

        container.publish(ProviderFixture.PROVIDED_ID);

        expect(ProviderFixture.publishCalled).toBe(true);
        expect(container.isPublished(ProviderFixture.PROVIDED_ID)).toBe(true);
    });

    it('a published id is no longer deferred', () => {
        container.register(new ProviderFixture());

        container.publish(ProviderFixture.PROVIDED_ID);

        expect(container.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(false);
        expect(container.isDeferred(ProviderFixture.PROVIDED_SECONDARY_ID)).toBe(true);
        // The publisher of the fixture registers nothing, so no form of the id is left
        expect(container.has(ProviderFixture.PROVIDED_ID)).toBe(false);
    });

    it('an id that a caller binds is no longer deferred, and its publisher never runs', () => {
        container.register(new ProviderFixture());

        container.bind(ProviderFixture.PROVIDED_ID, (c) => ServiceFixture.make(c));

        expect(container.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(false);
        expect(container.get(ProviderFixture.PROVIDED_ID)).toBeInstanceOf(ServiceFixture);
        expect(ProviderFixture.publishCalled).toBe(false);
    });

    it('publish is a no-op for an unknown id', () => {
        expect(() => {
            container.publish('NotDeferred');
        }).not.toThrow();
    });

    it('resolving a deferred id publishes it before resolving', () => {
        container.register(new ProviderFixture());

        // The fixture publisher only flips a flag (it does not register the service), so resolution still throws.
        expect(() => container.getSingleton(ProviderFixture.PROVIDED_ID)).toThrow(ContainerInvalidReferenceException);
        expect(ProviderFixture.publishCalled).toBe(true);
    });

    it.each([
        ['get', (c: Container): object => c.get(SERVICE_ID)],
        ['getService', (c: Container): object => c.getService(SERVICE_ID)],
        ['getAliased', (c: Container): object => c.getAliased('alias')],
    ])('%s gives a factory no arguments when the caller passes none', (_operation, resolve) => {
        const received: unknown[] = [];
        container.bind(SERVICE_ID, (c, args) => {
            received.push(args);

            return ServiceFixture.make(c);
        });
        container.bindAlias('alias', SERVICE_ID);

        resolve(container);

        expect(received).toStrictEqual([[]]);
    });

    it.each([
        ['get', (c: Container): object => c.get(SERVICE_ID, ['first', 2])],
        ['get of an alias', (c: Container): object => c.get('alias', ['first', 2])],
        ['getService', (c: Container): object => c.getService(SERVICE_ID, ['first', 2])],
        ['getAliased', (c: Container): object => c.getAliased('alias', ['first', 2])],
    ])('%s passes the arguments of the caller to the factory', (_operation, resolve) => {
        const received: unknown[] = [];
        container.bind(SERVICE_ID, (c, args) => {
            received.push(args);

            return ServiceFixture.make(c);
        });
        container.bindAlias('alias', SERVICE_ID);

        resolve(container);

        expect(received).toStrictEqual([['first', 2]]);
    });

    it('a singleton factory gets no arguments, even when the caller passes some', () => {
        const received: unknown[] = [];
        container.bindSingleton(SINGLETON_ID, (c, args) => {
            received.push(args);

            return SingletonFixture.make(c);
        });

        container.get(SINGLETON_ID, ['argument']);

        expect(received).toStrictEqual([[]]);
    });

    it('getService publishes a deferred id before it resolves', () => {
        container.setFromData(
            new ContainerData({
                deferredCallback: { [SERVICE_ID]: (c) => void c.bind(SERVICE_ID, (c) => ServiceFixture.make(c)) },
            }),
        );

        expect(container.getService(SERVICE_ID)).toBeInstanceOf(ServiceFixture);
    });

    it.each([
        ['the constructor', (data: ContainerData): Container => new Container(data)],
        [
            'setFromData',
            (data: ContainerData): Container => {
                const target = new Container();
                target.setFromData(data);

                return target;
            },
        ],
    ])('%s imports every kind of registration that getData exports', (_operation, load) => {
        container.bind(SERVICE_ID, (c) => ServiceFixture.make(c));
        container.bindSingleton(SINGLETON_ID, (c) => SingletonFixture.make(c));
        container.bindAlias('alias', SINGLETON_ID);
        container.register(new PublishingProviderFixture());

        const target = load(container.getData());

        expect(target.getService(SERVICE_ID)).toBeInstanceOf(ServiceFixture);
        expect(target.getSingleton(SINGLETON_ID)).toBe(target.getSingleton(SINGLETON_ID));
        expect(target.getAliased('alias')).toBe(target.getSingleton(SINGLETON_ID));
        expect(target.getSingleton(PublishingProviderFixture.PROVIDED_ID)).toBeInstanceOf(SingletonFixture);
        // Each container builds its own object from the registration
        expect(target.getSingleton(SINGLETON_ID)).not.toBe(container.getSingleton(SINGLETON_ID));
    });

    it('get throws for a non-existent id', () => {
        expect(() => container.get('Missing')).toThrow(ContainerInvalidReferenceException);
    });

    it('getSingleton throws for a non-existent id', () => {
        expect(() => container.getSingleton(SERVICE_ID)).toThrow(ContainerInvalidReferenceException);
    });

    it('getAliased throws for a non-existent alias', () => {
        expect(() => container.getAliased('Missing')).toThrow(ContainerInvalidReferenceException);
    });

    it('getService throws for a non-existent id', () => {
        expect(() => container.getService(SERVICE_ID)).toThrow(ContainerInvalidReferenceException);
    });

    it('getData returns the registered deferred callbacks and empty collections', () => {
        container.register(new ProviderFixture());

        const data = container.getData();

        expect(typeof data.deferredCallback[ProviderFixture.PROVIDED_ID]).toBe('function');
        expect(typeof data.deferredCallback[ProviderFixture.PROVIDED_SECONDARY_ID]).toBe('function');
        expect(data.aliases).toStrictEqual({});
        expect(data.services).toStrictEqual({});
        expect(data.singletons).toStrictEqual({});
    });

    it('setFromData copies deferred state into another container', () => {
        container.register(new ProviderFixture());
        const data = container.getData();

        const target = new Container();
        expect(target.has(ProviderFixture.PROVIDED_ID)).toBe(false);

        target.setFromData(data);

        expect(target.has(ProviderFixture.PROVIDED_ID)).toBe(true);
    });

    it('setFromData merges with what the container holds, and the incoming registration wins', () => {
        container.bindSingleton('KeptSingleton', (c) => SingletonFixture.make(c));
        container.bind('KeptService', (c) => ServiceFixture.make(c));
        container.bindAlias('keptAlias', 'KeptService');
        container.register(new PublishingProviderFixture());
        container.bindAlias('movedAlias', 'KeptService');
        container.bind('Replaced', (c) => ServiceFixture.make(c));
        container.setFromData(
            new ContainerData({
                deferredCallback: { Published: (c) => void c.bind('Published', (c) => ServiceFixture.make(c)) },
            }),
        );

        const incoming = new Container();
        incoming.bindSingleton('NewSingleton', (c) => SingletonFixture.make(c));
        incoming.bind('Replaced', (c) => SingletonFixture.make(c));
        incoming.bindAlias('movedAlias', 'Replaced');
        incoming.register(new ProviderFixture());
        incoming.setFromData(
            new ContainerData({
                deferredCallback: { Published: (c) => void c.bind('Published', (c) => SingletonFixture.make(c)) },
            }),
        );
        container.setFromData(incoming.getData());

        expect(container.isSingletonBinding('KeptSingleton')).toBe(true);
        expect(container.isSingletonBinding('NewSingleton')).toBe(true);
        expect(container.getAliased('keptAlias')).toBeInstanceOf(ServiceFixture);
        expect(container.isDeferred(PublishingProviderFixture.PROVIDED_ID)).toBe(true);
        expect(container.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(true);
        expect(container.getService('Replaced')).toBeInstanceOf(SingletonFixture);
        expect(container.getService('Published')).toBeInstanceOf(SingletonFixture);
        expect(container.getAliased('movedAlias')).toBeInstanceOf(SingletonFixture);
    });

    it('constructs from existing data', () => {
        container.register(new ProviderFixture());
        const data = container.getData();

        const target = new Container(data);

        expect(target.has(ProviderFixture.PROVIDED_ID)).toBe(true);
    });

    it('bindAlias rejects a chain that returns to the alias', () => {
        const container = new Container();
        container.bindAlias('first', 'second');

        expect(() => container.bindAlias('second', 'first')).toThrow(ContainerCyclicAliasException);
    });

    it('bindAlias rejects a longer chain that returns to the alias', () => {
        const container = new Container();
        container.bindAlias('first', 'second');
        container.bindAlias('second', 'third');

        expect(() => container.bindAlias('third', 'first')).toThrow(ContainerCyclicAliasException);
    });

    it('bindAlias allows a chain that does not return, and getAliasedId reads one hop', () => {
        const container = new Container();
        container.bindAlias('first', 'second');
        container.bindAlias('second', SERVICE_ID);

        expect(container.getAliasedId('first')).toBe('second');
        expect(container.getAliasedId('second')).toBe(SERVICE_ID);
        expect(container.getAliasedId('unknown')).toBeUndefined();
    });

    it('bindAlias names the pair for an alias of itself, because no chain exists yet', () => {
        const container = new Container();

        expect(() => container.bindAlias('self', 'self')).toThrow('Alias `self` cannot point at itself.');
    });

    it('bindAlias rejects an alias of itself', () => {
        const container = new Container();

        expect(() => container.bindAlias(SERVICE_ID, SERVICE_ID)).toThrow(ContainerCyclicAliasException);
    });

    it('setFromData rejects a cyclic alias map', () => {
        const container = new Container();
        // setFromData() is an entry point for aliases, so it validates them too
        const data = new ContainerData({ aliases: { first: 'second', second: 'first' } });

        expect(() => {
            container.setFromData(data);
        }).toThrow(ContainerCyclicAliasException);
    });

    it('setFromData leaves the alias map alone when it is cyclic', () => {
        const container = new Container();
        container.bindAlias('kept', SERVICE_ID);
        const data = new ContainerData({ aliases: { first: 'second', second: 'first' } });

        expect(() => {
            container.setFromData(data);
        }).toThrow(ContainerCyclicAliasException);

        // The container a caller keeps holds no part of the rejected map
        expect(container.getAliasedId('kept')).toBe(SERVICE_ID);
        expect(container.getAliasedId('first')).toBeUndefined();
    });

    it('the constructor rejects an alias of itself in the map', () => {
        const data = new ContainerData({ aliases: { [SERVICE_ID]: SERVICE_ID } });

        expect(() => new Container(data)).toThrow(ContainerCyclicAliasException);
    });

    it('getAliasedId does not read a key from the prototype', () => {
        const container = new Container();

        expect(container.getAliasedId('toString')).toBeUndefined();
    });

    it('the constructor rejects a cyclic alias map an alias is no part of', () => {
        // 'third' sits outside the cycle and is swept first, so its walk needs a bound
        const data = new ContainerData({ aliases: { third: 'first', first: 'second', second: 'first' } });

        expect(() => new Container(data)).toThrow(ContainerCyclicAliasException);
    });

    it('keeps the instance a factory registered for its own id', () => {
        const container = new Container();
        const published = new SingletonFixture();
        container.bindSingleton('LateRegistrar', (c) => {
            c.setSingleton('LateRegistrar', published);

            return SingletonFixture.make(c);
        });

        // The factory put one in the map, so that is the one every reader gets
        expect(container.getSingleton('LateRegistrar')).toBe(published);
    });

    it('setFromData walks a chain on past an alias the container already held', () => {
        const container = new Container();
        container.bindAlias('middle', SERVICE_ID);

        // The walk leaves the incoming map at 'middle' and reads the installed alias
        container.setFromData(new ContainerData({ aliases: { outer: 'middle' } }));

        expect(container.getAliasedId('outer')).toBe('middle');
    });

    it('setFromData rejects a chain that returns through an alias the container already held', () => {
        const container = new Container();
        container.bindAlias('middle', 'outer');

        expect(() => {
            container.setFromData(new ContainerData({ aliases: { outer: 'middle' } }));
        }).toThrow(ContainerCyclicAliasException);
    });

    it('the constructor accepts a map of aliases that do not return', () => {
        const data = new ContainerData({ aliases: { first: 'second', second: SERVICE_ID } });

        const container = new Container(data);

        expect(container.getAliasedId('first')).toBe('second');
        expect(container.getAliasedId('second')).toBe(SERVICE_ID);
    });

    it('the constructor rejects a cyclic alias map', () => {
        const data = new ContainerData({ aliases: { first: 'second', second: 'first' } });

        expect(() => new Container(data)).toThrow(ContainerCyclicAliasException);
    });

    describe.for([
        ['bind', VectorLoaderFixture.provide('container.manager.container.bind')],
        ['bind-alias', VectorLoaderFixture.provide('container.manager.container.bind-alias')],
        ['bind-singleton', VectorLoaderFixture.provide('container.manager.container.bind-singleton')],
        ['construct', VectorLoaderFixture.provide('container.manager.container.construct')],
        ['get', VectorLoaderFixture.provide('container.manager.container.get')],
        ['get-aliased', VectorLoaderFixture.provide('container.manager.container.get-aliased')],
        ['get-aliased-id', VectorLoaderFixture.provide('container.manager.container.get-aliased-id')],
        ['get-data', VectorLoaderFixture.provide('container.manager.container.get-data')],
        ['get-service', VectorLoaderFixture.provide('container.manager.container.get-service')],
        ['get-singleton', VectorLoaderFixture.provide('container.manager.container.get-singleton')],
        ['has', VectorLoaderFixture.provide('container.manager.container.has')],
        ['is-alias', VectorLoaderFixture.provide('container.manager.container.is-alias')],
        ['is-deferred', VectorLoaderFixture.provide('container.manager.container.is-deferred')],
        ['is-published', VectorLoaderFixture.provide('container.manager.container.is-published')],
        ['is-service', VectorLoaderFixture.provide('container.manager.container.is-service')],
        ['is-singleton', VectorLoaderFixture.provide('container.manager.container.is-singleton')],
        ['is-singleton-binding', VectorLoaderFixture.provide('container.manager.container.is-singleton-binding')],
        ['is-singleton-instance', VectorLoaderFixture.provide('container.manager.container.is-singleton-instance')],
        ['publish', VectorLoaderFixture.provide('container.manager.container.publish')],
        ['register', VectorLoaderFixture.provide('container.manager.container.register')],
        ['set-from-data', VectorLoaderFixture.provide('container.manager.container.set-from-data')],
        ['set-singleton', VectorLoaderFixture.provide('container.manager.container.set-singleton')],
    ] as const)('%s vectors', ([, cases]) => {
        it.for(cases)('$id', async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                ContainerStepRunnerFixture.run(input),
            );
        });
    });
});
