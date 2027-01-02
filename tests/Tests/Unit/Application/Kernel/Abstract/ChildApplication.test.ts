/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Config } from '../../../../../../src/Valkyrja/Application/Data/Config.ts';
import { ChildApplication } from '../../../../../../src/Valkyrja/Http/Application/Kernel/ChildApplication.ts';
import { ValkyrjaFixture } from '../../../../Fixtures/Application/Kernel/ValkyrjaFixture.ts';
import { ContainerData } from '../../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { SingletonFixture } from '../../../../Fixtures/Container/SingletonFixture.ts';
import { ChildApplicationFixture } from '../../../../Fixtures/Application/Kernel/ChildApplicationFixture.ts';
import { ConfigVectorFixture } from '../../../../Fixtures/Application/Vector/ConfigVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ConfigVectorInputContract } from '../../../../Fixtures/Application/Vector/Contract/ConfigVectorInputContract.ts';

import type { ApplicationContract } from '../../../../../../src/Valkyrja/Application/Kernel/Contract/ApplicationContract.ts';

const SINGLETON_ID = 'SingletonFixture';

/**
 * Build the parent application of a vector, and a child of it with a container of its own.
 */
function makeChild(input: unknown): {
    child: ChildApplicationFixture;
    childContainer: ChildContainer;
    parent: ValkyrjaFixture;
    fixture: ConfigVectorFixture;
} {
    const fixture = new ConfigVectorFixture((input as { parent?: ConfigVectorInputContract }).parent ?? {});
    const container = new Container();
    const parent = new ValkyrjaFixture(container, fixture.config);
    const childContainer = new ChildContainer(container, new ContainerData());

    return { child: new ChildApplicationFixture(parent, childContainer), childContainer, parent, fixture };
}

describe('ChildApplication', () => {
    let parentContainer: Container;
    let parent: ValkyrjaFixture;
    let childContainer: ChildContainer;
    let child: ChildApplication;

    beforeEach(() => {
        parentContainer = new Container();
        parent = new ValkyrjaFixture(parentContainer, new Config());
        childContainer = new ChildContainer(parentContainer, new ContainerData());
        child = new ChildApplication(parent, childContainer);
    });

    it('getContainer returns the child container, not the parent container', () => {
        expect(child.getContainer()).toBe(childContainer);
        expect(child.getContainer()).not.toBe(parent.getContainer());
    });

    it('publishProviderCallbacks delegates to the parent (callback receives the parent)', () => {
        let received: ApplicationContract | null = null;

        const callbackParentContainer = new Container();
        const callbackParent = new ValkyrjaFixture(
            callbackParentContainer,
            new Config(
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                [
                    (app: ApplicationContract): void => {
                        received = app;
                    },
                ],
            ),
        );
        const callbackChild = new ChildApplication(
            callbackParent,
            new ChildContainer(callbackParentContainer, new ContainerData()),
        );

        callbackChild.publishProviderCallbacks();

        expect(received).toBe(callbackParent);
        expect(received).not.toBe(callbackChild);
    });

    it('getProviders delegates to the parent', () => {
        const value = parent.getProviders();
        const spy = vi.spyOn(parent, 'getProviders').mockReturnValue(value);

        expect(child.getProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });

    it('getContainerProviders delegates to the parent', () => {
        const value = parent.getContainerProviders();
        const spy = vi.spyOn(parent, 'getContainerProviders').mockReturnValue(value);

        expect(child.getContainerProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });

    it('getEventProviders delegates to the parent', () => {
        const value = parent.getEventProviders();
        const spy = vi.spyOn(parent, 'getEventProviders').mockReturnValue(value);

        expect(child.getEventProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });

    it('getCliProviders delegates to the parent', () => {
        const value = parent.getCliProviders();
        const spy = vi.spyOn(parent, 'getCliProviders').mockReturnValue(value);

        expect(child.getCliProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });

    it('getHttpProviders delegates to the parent', () => {
        const value = parent.getHttpProviders();
        const spy = vi.spyOn(parent, 'getHttpProviders').mockReturnValue(value);

        expect(child.getHttpProviders()).toBe(value);
        expect(spy).toHaveBeenCalledOnce();
    });

    it('getDebugMode delegates to the parent', () => {
        expect(child.getDebugMode()).toBe(parent.getDebugMode());
    });

    it('getEnvironment delegates to the parent', () => {
        expect(child.getEnvironment()).toBe(parent.getEnvironment());
    });

    it('getVersion delegates to the parent', () => {
        expect(child.getVersion()).toBe(parent.getVersion());
    });

    it('child container writes do not affect the parent container', () => {
        child.getContainer().setSingleton(SINGLETON_ID, new SingletonFixture());

        expect(parent.getContainer().isSingletonInstance(SINGLETON_ID)).toBe(false);
    });

    it('child container serves its own registrations', () => {
        const instance = new SingletonFixture();
        child.getContainer().setSingleton(SINGLETON_ID, instance);

        expect(child.getContainer().getSingleton(SINGLETON_ID)).toBe(instance);
    });

    it('multiple children have independent containers but share parent delegation', () => {
        const child2 = new ChildApplication(parent, new ChildContainer(parentContainer, new ContainerData()));

        expect(child.getContainer()).not.toBe(child2.getContainer());
        expect(child.getEnvironment()).toBe(child2.getEnvironment());
    });

    it('writes to one child container are isolated from sibling children', () => {
        const child2 = new ChildApplication(parent, new ChildContainer(parentContainer, new ContainerData()));

        child.getContainer().setSingleton(SINGLETON_ID, new SingletonFixture());

        expect(child2.getContainer().isSingletonInstance(SINGLETON_ID)).toBe(false);
    });

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-container'))(
        'application.kernel.abstract.child-application.get-container: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = makeChild(input);

                return {
                    isChildContainer: vector.child.getContainer() === vector.childContainer,
                    isParentContainer: vector.child.getContainer() === vector.parent.getContainer(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-debug-mode'))(
        'application.kernel.abstract.child-application.get-debug-mode: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return makeChild(input).child.getDebugMode();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-environment'))(
        'application.kernel.abstract.child-application.get-environment: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return makeChild(input).child.getEnvironment();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-version'))(
        'application.kernel.abstract.child-application.get-version: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return makeChild(input).child.getVersion();
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-container-providers'))(
        'application.kernel.abstract.child-application.get-container-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = makeChild(input);

                return vector.fixture.idsOf(vector.child.getContainerProviders());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-event-providers'))(
        'application.kernel.abstract.child-application.get-event-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = makeChild(input);

                return vector.fixture.idsOf(vector.child.getEventProviders());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.get-providers'))(
        'application.kernel.abstract.child-application.get-providers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = makeChild(input);

                return vector.fixture.idsOf(vector.child.getProviders());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('application.kernel.abstract.child-application.publish-provider-callbacks'))(
        'application.kernel.abstract.child-application.publish-provider-callbacks: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = makeChild(input);

                vector.child.publishProviderCallbacks();

                const received = vector.fixture.received;

                return {
                    calls: received.length,
                    received: received.every((application) => application === vector.parent) ? 'parent' : 'child',
                };
            });
        },
    );
});
