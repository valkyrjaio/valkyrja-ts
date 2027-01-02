/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorInput } from '@valkyrjaio/ci-forseti/Vector/VectorInput.ts';

import { ContainerData } from '../../../../../src/Valkyrja/Container/Data/ContainerData.ts';
import { ChildContainer } from '../../../../../src/Valkyrja/Container/Manager/ChildContainer.ts';
import { Container } from '../../../../../src/Valkyrja/Container/Manager/Container.ts';

import { VectorAssertFixture } from '../../Vector/VectorAssertFixture.ts';
import { LabeledObjectFixture } from './LabeledObjectFixture.ts';
import { PublishersProviderFixture } from './PublishersProviderFixture.ts';

import type { VectorStep } from '@valkyrjaio/ci-forseti/Vector/Data/VectorStep.ts';
import type { ContainerContract } from '../../../../../src/Valkyrja/Container/Manager/Contract/ContainerContract.ts';
import type { ContainerVectorDataContract } from './Contract/ContainerVectorDataContract.ts';
import type { ContainerVectorFactoryContract } from './Contract/ContainerVectorFactoryContract.ts';
import type { ContainerVectorStepContract } from './Contract/ContainerVectorStepContract.ts';

/**
 * Runs the steps of a container vector over the containers that the steps name, and projects each result.
 */
export class ContainerStepRunnerFixture {
    /**
     * The name of the container that a step with no `on` runs on.
     */
    private static readonly FIRST = 'parent';

    private readonly containers = new Map<string, ContainerContract>();

    private readonly caseObjects = new Map<string, LabeledObjectFixture>();

    /**
     * Run the steps of one case, and return the projected result of each step.
     */
    static async run(input: unknown): Promise<unknown[]> {
        const runner = new ContainerStepRunnerFixture();

        return await VectorAssertFixture.runner.runSteps(
            VectorInput.map(input)['steps'],
            (step) => runner.call(step, () => runner.getContainer(step.on ?? ContainerStepRunnerFixture.FIRST)),
            (step, result) => runner.project(step.call, result),
        );
    }

    /**
     * Run the nested steps of a factory or a publisher on the container that it receives.
     */
    private runNested(container: ContainerContract, steps: unknown): void {
        VectorAssertFixture.runner.runNestedStepsSync(steps, (step) =>
            this.call(step, () => (step.on === null ? container : this.getContainer(step.on))),
        );
    }

    /**
     * Call the method that a step names, with each described argument in the form that the container takes.
     */
    private call(step: VectorStep, getContainer: () => ContainerContract): unknown {
        const [first, second] = step.args;
        const id = first as string;

        switch (step.call) {
            case 'construct':
                return this.containers.set(ContainerStepRunnerFixture.FIRST, new Container(this.getData(first)));
            case 'createChild':
                this.createChild(getContainer(), id, (second as { snapshot: boolean }).snapshot);

                return null;
            case 'bind':
                return getContainer().bind(id, this.getFactory(id, second));
            case 'bindSingleton':
                return getContainer().bindSingleton(id, this.getFactory(id, second));
            case 'setSingleton':
                return getContainer().setSingleton(
                    id,
                    second === undefined ? new LabeledObjectFixture(id) : this.getCaseObject(second as string),
                );
            case 'register':
                getContainer().register(this.getProvider(first));

                return null;
            case 'setFromData':
                getContainer().setFromData(this.getData(first));

                return null;
            default:
                return VectorAssertFixture.callVectorStep(getContainer(), step);
        }
    }

    /**
     * Get the container that the steps give a name, and create the first one when no step constructed it.
     */
    private getContainer(name: string): ContainerContract {
        const container = this.containers.get(name);

        if (container !== undefined) {
            return container;
        }

        if (name !== ContainerStepRunnerFixture.FIRST) {
            throw new VectorDefectException(`No step created the container \`${name}\``);
        }

        const first = new Container();

        this.containers.set(name, first);

        return first;
    }

    /**
     * Create a child of a container, with or without a copy of the data of the parent.
     */
    private createChild(parent: ContainerContract, name: string, snapshot: boolean): void {
        this.containers.set(name, new ChildContainer(parent, snapshot ? parent.getData() : new ContainerData()));
    }

    /**
     * Get the factory that a vector describes.
     */
    private getFactory(id: string, description: unknown): (container: ContainerContract) => object {
        const { builds, returns, returnsNothing, runs } = (description ?? {}) as ContainerVectorFactoryContract;

        return (container) => {
            this.runNested(container, runs ?? []);

            if (returnsNothing === true) {
                return undefined as unknown as object;
            }

            return returns === undefined ? new LabeledObjectFixture(builds ?? id) : this.getCaseObject(returns);
        };
    }

    /**
     * Get the publisher that runs the given steps.
     */
    private getPublisher(steps: ContainerVectorStepContract[]): (container: ContainerContract) => void {
        return (container) => {
            this.runNested(container, steps);
        };
    }

    /**
     * Get the provider that a vector describes, whose null publisher cannot be called.
     */
    private getProvider(description: unknown): PublishersProviderFixture {
        const { publishers } = description as { publishers: Record<string, ContainerVectorStepContract[] | null> };

        return new PublishersProviderFixture(
            this.mapValues(publishers, (_id, steps) => (steps === null ? null : this.getPublisher(steps))),
        );
    }

    /**
     * Get the container data that a vector describes.
     */
    private getData(description: unknown): ContainerData {
        const { aliases, callbacks, services, singletons } = description as ContainerVectorDataContract;

        return new ContainerData({
            aliases: aliases ?? {},
            deferredCallback: this.mapValues(callbacks ?? {}, (_id, steps) => this.getPublisher(steps)),
            services: this.mapValues(services ?? {}, (id, factory) => this.getFactory(id, factory)),
            singletons: Object.fromEntries((singletons ?? []).map((id) => [id, id])),
        });
    }

    /**
     * Get the one object of the case with a label, which the first use of the label creates.
     */
    private getCaseObject(label: string): LabeledObjectFixture {
        const object = this.caseObjects.get(label) ?? new LabeledObjectFixture(label);

        this.caseObjects.set(label, object);

        return object;
    }

    /**
     * Project the result of a call to neutral data.
     */
    private project(call: string, result: unknown): unknown {
        if (result instanceof LabeledObjectFixture) {
            return result.label;
        }

        if (result instanceof ContainerData) {
            return {
                aliases: result.aliases,
                callbacks: Object.keys(result.deferredCallback).sort(),
                services: Object.keys(result.services).sort(),
                singletons: Object.keys(result.singletons).sort(),
            };
        }

        return /^(get|has$|is)/.test(call) ? (result ?? null) : null;
    }

    /**
     * Map each value of a map, and keep its key.
     */
    private mapValues<T, R>(map: Record<string, T>, project: (key: string, value: T) => R): Record<string, R> {
        return Object.fromEntries(Object.entries(map).map(([key, value]) => [key, project(key, value)]));
    }
}
