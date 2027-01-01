/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { beforeEach, describe, expect, it } from 'vitest';

import { ContainerData } from '../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ContainerCyclicAliasException } from '../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerCyclicAliasException.ts';
import { ContainerInvalidReferenceException } from '../../../../../src/Valkyrja/Container/Throwable/Exception/ContainerInvalidReferenceException.ts';

import { ProviderFixture } from '../../../Fixtures/Container/Provider/ProviderFixture.ts';
import { PublishingProviderFixture } from '../../../Fixtures/Container/Provider/PublishingProviderFixture.ts';
import { ServiceFixture } from '../../../Fixtures/Container/ServiceFixture.ts';
import { SingletonFixture } from '../../../Fixtures/Container/SingletonFixture.ts';
import { ContainerStepRunnerFixture } from '../../../Fixtures/Container/Vector/ContainerStepRunnerFixture.ts';
import { VectorAssertFixture } from '../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../Fixtures/Vector/VectorLoaderFixture.ts';

const SERVICE_ID = 'ServiceFixture';
const SINGLETON_ID = 'SingletonFixture';

describe('ChildContainer', () => {
    let parent: Container;
    let child: ChildContainer;

    beforeEach(() => {
        parent = new Container();
        child = new ChildContainer(parent, new ContainerData());
    });

    it('isAlias falls back to the parent, and child aliases do not leak to the parent', () => {
        parent.bindAlias('parentAlias', SERVICE_ID);
        expect(child.isAlias('parentAlias')).toBe(true);
        expect(child.isAlias('unknown')).toBe(false);

        child.bindAlias('childAlias', SERVICE_ID);
        expect(child.isAlias('childAlias')).toBe(true);
        expect(parent.isAlias('childAlias')).toBe(false);
    });

    it('isService falls back to the parent, and child services do not leak to the parent', () => {
        parent.bind(SERVICE_ID, (c) => ServiceFixture.make(c));
        expect(child.isService(SERVICE_ID)).toBe(true);
        expect(child.isService('unknown')).toBe(false);

        const child2 = new ChildContainer(parent, new ContainerData());
        child2.bind('ChildOnly', (c) => ServiceFixture.make(c));
        expect(child2.isService('ChildOnly')).toBe(true);
        expect(parent.isService('ChildOnly')).toBe(false);
    });

    it('isSingletonInstance falls back to the parent, and child instances do not leak to the parent', () => {
        parent.setSingleton(SINGLETON_ID, new SingletonFixture());
        expect(child.isSingletonInstance(SINGLETON_ID)).toBe(true);
        expect(child.isSingleton(SINGLETON_ID)).toBe(true);

        const child2 = new ChildContainer(parent, new ContainerData());
        child2.setSingleton('ChildOnly', new SingletonFixture());
        expect(child2.isSingletonInstance('ChildOnly')).toBe(true);
        expect(parent.isSingletonInstance('ChildOnly')).toBe(false);
    });

    it('reads a deferred registration from the snapshot, and child registrations do not leak to the parent', () => {
        parent.register(new ProviderFixture());
        expect(new ChildContainer(parent, parent.getData()).isDeferred(ProviderFixture.PROVIDED_ID)).toBe(true);

        const freshParent = new Container();
        const freshChild = new ChildContainer(freshParent, new ContainerData());
        freshChild.register(new ProviderFixture());
        expect(freshChild.has(ProviderFixture.PROVIDED_ID)).toBe(true);
        expect(freshParent.has(ProviderFixture.PROVIDED_ID)).toBe(false);
    });

    it('an id that the parent published is not deferred in the child', () => {
        parent.register(new ProviderFixture());
        const snapshot = new ChildContainer(parent, parent.getData());
        expect(snapshot.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(true);

        parent.publish(ProviderFixture.PROVIDED_ID);

        expect(snapshot.isDeferred(ProviderFixture.PROVIDED_ID)).toBe(false);
    });

    it('isPublished falls back to the parent', () => {
        parent.bind(SERVICE_ID, (c) => ServiceFixture.make(c));
        expect(child.isPublished(SERVICE_ID)).toBe(true);

        child.bind('ChildService', (c) => ServiceFixture.make(c));
        expect(child.isPublished('ChildService')).toBe(true);
    });

    it('getSingleton resolves a singleton instance from the parent', () => {
        const instance = new SingletonFixture();
        parent.setSingleton(SINGLETON_ID, instance);

        expect(child.getSingleton(SINGLETON_ID)).toBe(instance);
    });

    it('getSingleton leaves the two containers holding different objects', () => {
        const registered = new SingletonFixture();
        parent.bindSingleton(SINGLETON_ID, (c) => {
            c.setSingleton(SINGLETON_ID, registered);

            return new SingletonFixture();
        });
        const freshChild = new ChildContainer(parent, parent.getData());

        // The parent runs its own factory, so the registration lands in the parent and
        // the child caches what the factory returned
        const fromChild = freshChild.getSingleton(SINGLETON_ID);

        expect(parent.getSingleton(SINGLETON_ID)).toBe(registered);
        expect(fromChild).not.toBe(registered);
        expect(freshChild.getSingleton(SINGLETON_ID)).toBe(fromChild);
    });

    it('getService resolves a service from the parent', () => {
        parent.bind(SERVICE_ID, (c) => ServiceFixture.make(c));

        expect(child.getService(SERVICE_ID)).toBeInstanceOf(ServiceFixture);
    });

    it('getAliased resolves an aliased service from the parent', () => {
        parent.bind(SERVICE_ID, (c) => ServiceFixture.make(c));
        parent.bindAlias('parentAlias', SERVICE_ID);

        expect(child.getAliased('parentAlias')).toBeInstanceOf(ServiceFixture);
    });

    it('getService resolves a service bound on the child itself', () => {
        child.bind('ChildService', (c) => ServiceFixture.make(c));

        expect(child.getService('ChildService')).toBeInstanceOf(ServiceFixture);
    });

    it('getAliased resolves an alias bound on the child itself', () => {
        child.bind('ChildService', (c) => ServiceFixture.make(c));
        child.bindAlias('childAlias', 'ChildService');

        expect(child.getAliased('childAlias')).toBeInstanceOf(ServiceFixture);
    });

    describe('as the worker uses it', () => {
        // The parent is configured at boot, then one snapshot builds each child
        const boot = (): Container => {
            const configured = new Container();
            configured.bindSingleton('Resolved', (c) => SingletonFixture.make(c));
            configured.bindSingleton('Unresolved', (c) => ServiceFixture.make(c));
            configured.bind('Fresh', (c) => ServiceFixture.make(c));
            configured.bindAlias('UnresolvedAlias', 'Unresolved');
            configured.bindAlias('ResolvedAlias', 'Resolved');

            return configured;
        };

        it('shares a singleton the parent resolved before the request loop', () => {
            const booted = boot();
            const shared = booted.getSingleton('Resolved');
            const request = new ChildContainer(booted, booted.getData());

            expect(request.get('Resolved')).toBe(shared);
            expect(request.get('ResolvedAlias')).toBe(shared);
        });

        it('builds a singleton the parent never resolved in the child, once', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());

            const built = request.get('Unresolved');

            expect(request.get('Unresolved')).toBe(built);
            expect(request.get('UnresolvedAlias')).toBe(built);
            expect(booted.isSingletonInstance('Unresolved')).toBe(false);
        });

        it('gives each request its own copy of an unresolved parent singleton', () => {
            const booted = boot();
            const data = booted.getData();

            const first = new ChildContainer(booted, data).get('Unresolved');
            const second = new ChildContainer(booted, data).get('Unresolved');

            expect(first).not.toBe(second);
            expect(booted.isSingletonInstance('Unresolved')).toBe(false);
        });

        it('keeps a request-scoped registration out of the parent and the next request', () => {
            const booted = boot();
            const data = booted.getData();
            const request = new ChildContainer(booted, data);
            const scoped = new SingletonFixture();
            request.setSingleton('RequestScoped', scoped);

            expect(request.get('RequestScoped')).toBe(scoped);
            expect(booted.has('RequestScoped')).toBe(false);
            expect(new ChildContainer(booted, data).has('RequestScoped')).toBe(false);
        });

        it('runs a plain parent binding for each request', () => {
            const booted = boot();
            const data = booted.getData();

            expect(new ChildContainer(booted, data).get('Fresh')).not.toBe(
                new ChildContainer(booted, data).get('Fresh'),
            );
        });

        it('reaches the parent binding through an alias the parent alone declares', () => {
            const booted = boot();
            booted.bind('Shadowed', (c) => ServiceFixture.make(c));
            booted.bindAlias('ShadowedFromParent', 'Shadowed');
            const request = new ChildContainer(booted, booted.getData());
            request.bind('Shadowed', (c) => SingletonFixture.make(c));

            expect(request.get('Shadowed')).toBeInstanceOf(SingletonFixture);
            expect(request.get('ShadowedFromParent')).toBeInstanceOf(ServiceFixture);
        });

        it('throws when neither container declares the alias', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());

            expect(() => request.getAliased('nothingDeclaresThis')).toThrow(ContainerInvalidReferenceException);
        });

        it('publishes a deferred parent target in the child', () => {
            const booted = boot();
            booted.register(new PublishingProviderFixture());
            booted.bindAlias('providedAlias', PublishingProviderFixture.PROVIDED_ID);
            const request = new ChildContainer(booted, booted.getData());

            // The child holds the same callback, so it publishes into itself
            const fromId = request.get(PublishingProviderFixture.PROVIDED_ID);
            const fromAlias = request.get('providedAlias');

            expect(fromId).toBe(fromAlias);
            expect(booted.isPublished(PublishingProviderFixture.PROVIDED_ID)).toBe(false);
            expect(booted.isSingletonInstance(PublishingProviderFixture.PROVIDED_ID)).toBe(false);
        });

        it('reuses a parent target the parent already published', () => {
            const booted = boot();
            booted.register(new PublishingProviderFixture());
            booted.bindAlias('providedAlias', PublishingProviderFixture.PROVIDED_ID);
            // The parent publishes at boot, so the request reuses what it holds
            const shared = booted.get(PublishingProviderFixture.PROVIDED_ID);
            const request = new ChildContainer(booted, booted.getData());

            expect(request.getAliased('providedAlias')).toBe(shared);
        });

        it('stops the walk at a parent service in the chain', () => {
            const booted = boot();
            // The parent answers 'middle' as a service, so it never reaches the rest
            booted.bindAlias('outer', 'middle');
            booted.bind('middle', (c) => ServiceFixture.make(c));
            booted.bindAlias('middle', 'Unresolved');
            const request = new ChildContainer(booted, booted.getData());

            expect(request.getAliased('outer')).toBeInstanceOf(ServiceFixture);
            expect(booted.isSingletonInstance('Unresolved')).toBe(false);
        });

        it('stops the walk at a deferred hop in the chain', () => {
            const booted = boot();
            // The parent publishes before it reads any map, so it stops at the deferred hop
            booted.register(new PublishingProviderFixture());
            booted.bindAlias('outer', PublishingProviderFixture.PROVIDED_ID);
            booted.bindAlias(PublishingProviderFixture.PROVIDED_ID, 'Fresh');
            const request = new ChildContainer(booted, booted.getData());

            // The child holds the same callback, so it publishes into itself
            const fromId = request.get(PublishingProviderFixture.PROVIDED_ID);

            expect(request.getAliased('outer')).toBe(fromId);
            expect(booted.isPublished(PublishingProviderFixture.PROVIDED_ID)).toBe(false);
            expect(booted.isSingletonInstance(PublishingProviderFixture.PROVIDED_ID)).toBe(false);
        });

        it('stops the walk at a parent instance in the chain', () => {
            const booted = boot();
            // The parent holds 'middle' as an instance, so it never reaches the rest
            const shared = new SingletonFixture();
            booted.bindAlias('outer', 'middle');
            booted.setSingleton('middle', shared);
            booted.bindAlias('middle', 'Fresh');
            const request = new ChildContainer(booted, booted.getData());

            expect(request.getAliased('outer')).toBe(shared);
        });

        it('stops the walk where the parent stops', () => {
            const booted = boot();
            // The parent answers 'middle' as a singleton, so it never reaches the rest
            booted.bindAlias('outer', 'middle');
            booted.bindSingleton('middle', (c) => SingletonFixture.make(c));
            booted.bindAlias('middle', 'Fresh');
            const request = new ChildContainer(booted, booted.getData());

            expect(request.getAliased('outer')).toBeInstanceOf(SingletonFixture);
            expect(booted.isSingletonInstance('middle')).toBe(false);
        });

        it('resolves a chain onto an unbuilt parent singleton in the child', () => {
            const booted = boot();
            booted.bindAlias('middle', 'Unresolved');
            booted.bindAlias('outer', 'middle');
            const request = new ChildContainer(booted, booted.getData());

            const instance = request.get('outer');

            expect(instance).toBeInstanceOf(ServiceFixture);
            expect(request.get('Unresolved')).toBe(instance);
            expect(booted.isSingletonInstance('Unresolved')).toBe(false);
        });

        it('throws for a parent chain that takes a hop and then dead-ends', () => {
            const booted = boot();
            // The chain leaves the parent's alias map at an id no map holds
            booted.bindAlias('outer', 'nothingDeclaresThis');
            const request = new ChildContainer(booted, booted.getData());

            expect(() => request.getAliased('outer')).toThrow(ContainerInvalidReferenceException);
        });

        it('ends the walk on a cycle across the two containers', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());
            request.setFromData(new ContainerData({ aliases: { second: 'first' } }));
            // The parent checks only its own map, so a later binding can still close a chain
            booted.bindAlias('first', 'second');

            // The pair is no part of that chain, so the walk ends rather than spinning
            request.bindAlias('third', 'first');

            expect(request.getAliasedId('third')).toBe('first');
        });

        it('throws for a cycle a nested parent holds', () => {
            const booted = boot();
            const middle = new ChildContainer(booted, booted.getData());
            middle.bindAlias('second', 'first');
            // The grandparent checks only its own map, so a later binding closes a chain
            booted.bindAlias('first', 'second');
            const request = new ChildContainer(middle, new ContainerData());

            expect(() => request.get('first')).toThrow(ContainerCyclicAliasException);
            expect(() => request.get('first')).toThrow(
                'Alias `second` cannot reach `first`, because the chain from `first` returns to `second`.',
            );
        });

        it('walks past a hop the parent published without binding it', () => {
            const booted = boot();
            // The publisher binds nothing for its own id, so the parent reads on past it
            booted.setFromData(new ContainerData({ deferredCallback: { Published: () => undefined } }));
            booted.publish('Published');
            booted.bindAlias('outer', 'Published');
            booted.bindAlias('Published', 'Unresolved');
            const request = new ChildContainer(booted, booted.getData());

            expect(request.getAliased('outer')).toBeInstanceOf(ServiceFixture);
            // The walk reaches the unbuilt singleton, so the child builds it
            expect(booted.isSingletonInstance('Unresolved')).toBe(false);
        });

        it('rejects a chain the child closes through the parent', () => {
            const booted = boot();
            booted.bindAlias('first', 'second');
            const request = new ChildContainer(booted, booted.getData());

            expect(() => {
                request.setFromData(new ContainerData({ aliases: { second: 'first' } }));
            }).toThrow(ContainerCyclicAliasException);
        });

        it('answers a parent alias from the parent when both hold an instance', () => {
            const booted = boot();
            booted.bindSingleton('Held', () => new SingletonFixture());
            const shared = booted.getSingleton('Held');
            booted.bindAlias('parentAlias', 'Held');
            const request = new ChildContainer(booted, booted.getData());
            const scoped = new SingletonFixture();
            request.setSingleton('Held', scoped);

            // The child copied the marker, so only the parent's instance keeps the alias there
            expect(request.getAliased('parentAlias')).toBe(shared);
            expect(request.getAliased('parentAlias')).not.toBe(scoped);
        });

        it('answers a parent alias from the parent when the child holds the target', () => {
            const booted = boot();
            const shared = new SingletonFixture();
            const scoped = new SingletonFixture();
            booted.setSingleton('Held', shared);
            booted.bindAlias('parentAlias', 'Held');
            const request = new ChildContainer(booted, booted.getData());
            request.setSingleton('Held', scoped);

            // The alias belongs to the parent, so the parent answers it from its own maps
            expect(request.getAliased('parentAlias')).toBe(shared);
            expect(request.get('Held')).toBe(scoped);
        });

        it('throws for a parent alias when only the child holds the target', () => {
            const booted = boot();
            booted.bindAlias('parentAlias', 'Held');
            const request = new ChildContainer(booted, booted.getData());
            request.setSingleton('Held', new SingletonFixture());

            // The parent reads none of the child's maps, so it has nothing to answer with
            expect(() => request.getAliased('parentAlias')).toThrow(ContainerInvalidReferenceException);
        });

        it('accepts data with no alias when a chain already returns', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());
            request.setFromData(new ContainerData({ aliases: { second: 'first' } }));
            // The parent closes the chain after the child was built
            booted.bindAlias('first', 'second');

            // The call carries no alias, so a chain the container already held is no part of it
            request.setFromData(new ContainerData({ services: { Late: (c) => ServiceFixture.make(c) } }));

            expect(request.isService('Late')).toBe(true);
        });

        it('does not read an inherited key as an alias', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());

            expect(request.isAlias('toString')).toBe(false);
        });

        it('throws for a cycle two walks cross', () => {
            const booted = boot();
            // Markers with no service entry, so each walk stops at the hop it reaches
            booted.setFromData(new ContainerData({ singletons: { first: 'first', second: 'second' } }));
            const middle = new ChildContainer(booted, booted.getData());
            middle.bindAlias('second', 'first');
            // The parent closes the chain after the middle container was built
            booted.bindAlias('first', 'second');
            const request = new ChildContainer(middle, new ContainerData());

            expect(() => request.get('first')).toThrow(ContainerCyclicAliasException);
            expect(() => request.get('first')).toThrow('Alias `first` cannot reach `second`');
        });

        it('reaches the child binding when the parent never built the singleton', () => {
            const booted = boot();
            booted.bindAlias('parentAlias', 'Unresolved');
            const request = new ChildContainer(booted, booted.getData());
            request.bind('Unresolved', () => new SingletonFixture());

            // The child holds the copied marker, so it resolves the target with its own binding
            expect(request.getAliased('parentAlias')).toBeInstanceOf(SingletonFixture);
        });

        it('throws for a chain a factory closes', () => {
            const booted = boot();
            booted.bindAlias('cyclicAlias', 'Cyclic');
            booted.bindSingleton('Cyclic', (c) => SingletonFixture.make(c));
            const request = new ChildContainer(booted, booted.getData());
            // The factory registers nothing for its own id, so the chain returns to it
            request.bindSingleton('Cyclic', (c) => {
                c.get('cyclicAlias');

                return new SingletonFixture();
            });

            expect(() => request.getAliased('cyclicAlias')).toThrow(ContainerCyclicAliasException);
        });

        it('answers a factory that registered its own id while it ran', () => {
            const booted = boot();
            booted.bindAlias('cyclicAlias', 'Cyclic');
            booted.bindSingleton('Cyclic', (c) => SingletonFixture.make(c));
            const request = new ChildContainer(booted, booted.getData());
            // This class hands a parent factory to the parent, so the child runs its own
            request.bindSingleton('Cyclic', (c) => {
                const instance = new SingletonFixture();
                c.setSingleton('Cyclic', instance);
                c.get('cyclicAlias');

                return instance;
            });

            // The factory registered the target, so the alias answers rather than throwing
            expect(request.getAliased('cyclicAlias')).toBeInstanceOf(SingletonFixture);
        });

        it('delegates when the snapshot omits the parent callback', () => {
            const booted = boot();
            booted.register(new PublishingProviderFixture());
            booted.bindAlias('providedAlias', PublishingProviderFixture.PROVIDED_ID);
            const request = new ChildContainer(booted, new ContainerData());

            // The child holds no callback, so it leaves the publish to the parent
            expect(request.getAliased('providedAlias')).toBeInstanceOf(SingletonFixture);
            expect(booted.isPublished(PublishingProviderFixture.PROVIDED_ID)).toBe(true);
        });

        it('throws when only the child binds the target', () => {
            const booted = boot();
            booted.bindAlias('parentAlias', 'ChildOnly');
            const request = new ChildContainer(booted, booted.getData());
            request.bindSingleton('ChildOnly', (c) => SingletonFixture.make(c));

            // The parent declares the alias and holds no target, so it has nothing to answer
            expect(() => request.getAliased('parentAlias')).toThrow(ContainerInvalidReferenceException);
        });

        it('keeps a parent binding when the child shadows it with a singleton', () => {
            const booted = boot();
            booted.bindAlias('fromParent', 'Fresh');
            const request = new ChildContainer(booted, booted.getData());
            request.bindSingleton('Fresh', (c) => SingletonFixture.make(c));

            // The parent would build its own binding, so the alias stays with the parent
            expect(request.getAliased('fromParent')).toBeInstanceOf(ServiceFixture);
            expect(request.get('Fresh')).toBeInstanceOf(SingletonFixture);
        });

        it('delegates when the snapshot omits the parent marker', () => {
            const booted = boot();
            booted.bindAlias('fromParent', 'Unresolved');
            const request = new ChildContainer(booted, new ContainerData());

            // The child holds no marker, so it leaves the target to the parent
            expect(request.getAliased('fromParent')).toBe(request.getAliased('fromParent'));
            expect(booted.isSingletonInstance('Unresolved')).toBe(true);
        });

        it('accepts an alias that only reaches a chain it is no part of', () => {
            const booted = boot();
            const request = new ChildContainer(booted, booted.getData());
            request.setFromData(new ContainerData({ aliases: { second: 'first' } }));
            // The parent closes the chain after the child was built
            booted.bindAlias('first', 'second');

            // bindAlias accepts the same pair, so this entry point accepts it too
            request.setFromData(new ContainerData({ aliases: { fourth: 'first' } }));

            expect(request.getAliasedId('fourth')).toBe('first');
        });

        it.each([
            ['a service', 'Echo'],
            ['an alias', 'echoAlias'],
        ])('passes the arguments of the caller on to %s of the parent', (_kind, id) => {
            const received: unknown[] = [];
            const booted = boot();
            booted.bind('Echo', (c, args) => {
                received.push(args);

                return ServiceFixture.make(c);
            });
            booted.bindAlias('echoAlias', 'Echo');

            new ChildContainer(booted, booted.getData()).get(id, ['first', 2]);

            expect(received).toStrictEqual([['first', 2]]);
        });

        it.each([
            ['a service', 'Echo'],
            ['an alias', 'echoAlias'],
        ])('passes the arguments of the caller to %s of its own', (_kind, id) => {
            const received: unknown[] = [];
            const request = new ChildContainer(boot(), new ContainerData());
            request.bind('Echo', (c, args) => {
                received.push(args);

                return ServiceFixture.make(c);
            });
            request.bindAlias('echoAlias', 'Echo');

            request.get(id, ['first', 2]);

            expect(received).toStrictEqual([['first', 2]]);
        });

        it('passes the arguments of the caller to the target of a parent alias that it publishes itself', () => {
            const received: unknown[] = [];
            const booted = boot();
            booted.setFromData(
                new ContainerData({
                    deferredCallback: {
                        Echo: (container) =>
                            void container.bind('Echo', (c, args) => {
                                received.push(args);

                                return ServiceFixture.make(c);
                            }),
                    },
                }),
            );
            booted.bindAlias('echoAlias', 'Echo');

            new ChildContainer(booted, booted.getData()).get('echoAlias', ['first', 2]);

            expect(booted.isPublished('Echo')).toBe(false);
            expect(received).toStrictEqual([['first', 2]]);
        });

        it('gives the factory of a singleton no arguments', () => {
            const received: unknown[] = [];
            const request = new ChildContainer(boot(), new ContainerData());
            request.bindSingleton('Scoped', (c, args) => {
                received.push(args);

                return SingletonFixture.make(c);
            });

            request.get('Scoped', ['argument']);

            expect(received).toStrictEqual([[]]);
        });

        it('resolves a parent alias again after the factory of its target failed', () => {
            const booted = boot();
            let attempts = 0;
            booted.bindSingleton('Flaky', (c) => {
                attempts++;

                if (attempts === 1) {
                    throw new Error('The first attempt fails');
                }

                return SingletonFixture.make(c);
            });
            booted.bindAlias('flakyAlias', 'Flaky');
            const request = new ChildContainer(booted, booted.getData());

            expect(() => request.get('flakyAlias')).toThrow('The first attempt fails');
            expect(request.get('flakyAlias')).toBeInstanceOf(SingletonFixture);
        });

        it('throws for a cycle a nested parent holds that the id is no part of', () => {
            const booted = boot();
            const middle = new ChildContainer(booted, booted.getData());
            middle.bindAlias('second', 'first');
            // The grandparent checks only its own map, so a later binding closes a chain
            booted.bindAlias('first', 'second');
            booted.bindAlias('third', 'first');
            const request = new ChildContainer(middle, new ContainerData());

            expect(() => request.get('third')).toThrow(ContainerCyclicAliasException);
        });

        it('answers a parent alias from the parent when only the child holds a publisher for the target', () => {
            const booted = boot();
            // The parent holds a service and no publisher for the id
            booted.setFromData(
                new ContainerData({
                    services: { [PublishingProviderFixture.PROVIDED_ID]: (c) => ServiceFixture.make(c) },
                }),
            );
            booted.bindAlias('providedAlias', PublishingProviderFixture.PROVIDED_ID);
            const request = new ChildContainer(booted, booted.getData());
            request.register(new PublishingProviderFixture());

            expect(request.getAliased('providedAlias')).toBeInstanceOf(ServiceFixture);
            expect(request.get(PublishingProviderFixture.PROVIDED_ID)).toBeInstanceOf(SingletonFixture);
        });

        it('does not read an inherited key from the maps the walk consults', () => {
            const booted = boot();
            booted.bindAlias('outer', 'toString');
            const request = new ChildContainer(booted, booted.getData());

            expect(() => request.get('outer')).toThrow(ContainerInvalidReferenceException);
        });
    });

    describe.for([
        ['bind-alias', VectorLoaderFixture.provide('container.manager.child-container.bind-alias')],
        ['get', VectorLoaderFixture.provide('container.manager.child-container.get')],
        ['get-aliased', VectorLoaderFixture.provide('container.manager.child-container.get-aliased')],
        ['get-aliased-id', VectorLoaderFixture.provide('container.manager.child-container.get-aliased-id')],
        ['get-service', VectorLoaderFixture.provide('container.manager.child-container.get-service')],
        ['get-singleton', VectorLoaderFixture.provide('container.manager.child-container.get-singleton')],
        ['has', VectorLoaderFixture.provide('container.manager.child-container.has')],
        ['is-alias', VectorLoaderFixture.provide('container.manager.child-container.is-alias')],
        ['is-published', VectorLoaderFixture.provide('container.manager.child-container.is-published')],
        ['is-service', VectorLoaderFixture.provide('container.manager.child-container.is-service')],
        ['is-singleton-binding', VectorLoaderFixture.provide('container.manager.child-container.is-singleton-binding')],
        [
            'is-singleton-instance',
            VectorLoaderFixture.provide('container.manager.child-container.is-singleton-instance'),
        ],
        ['publish', VectorLoaderFixture.provide('container.manager.child-container.publish')],
        ['set-from-data', VectorLoaderFixture.provide('container.manager.child-container.set-from-data')],
    ] as const)('%s vectors', ([, cases]) => {
        it.for(cases)('$id', async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                ContainerStepRunnerFixture.run(input),
            );
        });
    });
});
