/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { execFileSync } from 'node:child_process';
import {
    copyFileSync,
    existsSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    realpathSync,
    rmSync,
    statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { VectorCaseContract } from './Contract/VectorCaseContract.ts';

/**
 * Reads the test vectors of the architecture checkout as cases that a unit test provides.
 */
export class VectorLoaderFixture {
    /**
     * The environment variable that holds the path to the architecture checkout.
     */
    static readonly PATH_VARIABLE = 'VALKYRJA_VECTORS_PATH';

    /**
     * The fixture copies that this test process made, removed when the process ends.
     */
    private static readonly copies: string[] = [];

    /**
     * @param architecturePath The absolute path to the architecture checkout
     * @param manifestPath     The absolute path to parity.json
     */
    constructor(
        private readonly architecturePath: string,
        private readonly manifestPath: string,
    ) {}

    /**
     * Create a loader from the environment and the manifest at the root of this repository.
     */
    static fromEnvironment(): VectorLoaderFixture {
        const path = process.env[VectorLoaderFixture.PATH_VARIABLE];

        if (path === undefined || path === '' || !VectorLoaderFixture.isDirectory(join(path, 'component'))) {
            throw new Error(
                `Set ${VectorLoaderFixture.PATH_VARIABLE} to the absolute path of an architecture checkout at the pinned revision`,
            );
        }

        return new VectorLoaderFixture(path, fileURLToPath(new URL('../../../../parity.json', import.meta.url)));
    }

    /**
     * Get the cases of one operation from the environment's checkout, as data provider rows.
     */
    static provide(operation: string): VectorCaseContract[] {
        return VectorLoaderFixture.fromEnvironment().getCases(operation);
    }

    /**
     * Get the environment for a git command, without the variables that point git at another repository.
     */
    static getGitEnvironment(): NodeJS.ProcessEnv {
        // A git hook and `git rebase --exec` export GIT_DIR, which overrides the directory that `-C` names.
        return Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
    }

    /**
     * Get the adapter that a vector file names, or null when the file applies to every port.
     */
    private static getAdapter(vector: Record<string, unknown>): string | null {
        const adapter = vector['adapter'];

        if (adapter !== undefined && typeof adapter !== 'string') {
            throw new Error('The `adapter` of a vector file must be a string');
        }

        return adapter ?? null;
    }

    /**
     * Report whether a path is a directory.
     */
    private static isDirectory(path: string): boolean {
        return existsSync(path) && statSync(path).isDirectory();
    }

    /**
     * Remove a fixture copy and its directory when the test process ends.
     */
    private static removeOnExit(directory: string): void {
        if (VectorLoaderFixture.copies.length === 0) {
            process.on('exit', (): void => {
                for (const copy of VectorLoaderFixture.copies) {
                    rmSync(copy, { recursive: true, force: true });
                }
            });
        }

        VectorLoaderFixture.copies.push(directory);
    }

    /**
     * Get the cases of one operation as data provider rows.
     */
    getCases(operation: string): VectorCaseContract[] {
        const component = operation.slice(0, operation.indexOf('.'));
        const file = join(
            this.architecturePath,
            'component',
            component,
            'vectors',
            `${operation.slice(component.length + 1)}.json`,
        );

        if (!existsSync(file)) {
            throw new Error(`No vectors exist for the operation \`${operation}\``);
        }

        const vector = this.readJson(file);

        if (!this.isConsumed(component, vector)) {
            throw new Error(`The operation \`${operation}\` needs an adapter that parity.json does not declare`);
        }

        const compare = vector['compare'] === 'subset' ? 'subset' : 'exact';
        const declared = this.getDeclaredComponents().includes(component);
        const cases = Array.isArray(vector['cases']) ? (vector['cases'] as Record<string, unknown>[]) : [];

        // An operation with no case would register no test, and its consumer would check nothing.
        if (cases.length === 0) {
            throw new Error(`The vector file of the operation \`${operation}\` holds no cases`);
        }

        return cases.map((vectorCase): VectorCaseContract => {
            const row: Record<string, unknown> = { ...vectorCase, compare, declared };

            if ('input' in vectorCase) {
                row['input'] = this.resolveFixtures(component, vectorCase['input']);
            }

            return row as unknown as VectorCaseContract;
        });
    }

    /**
     * Get the architecture revision that the manifest pins.
     */
    getPinnedRevision(): string {
        const vectors = this.readJson(this.manifestPath)['vectors'];

        return typeof vectors === 'string' ? vectors : '';
    }

    /**
     * Get the revision of the architecture checkout, or null when the checkout is not a git checkout of its own.
     */
    getCheckoutRevision(): string | null {
        // A copy inside another repository would report that repository's revision, so the top level must be the checkout.
        const topLevel = this.runGit(['rev-parse', '--show-toplevel']);

        if (topLevel === null || realpathSync(topLevel) !== realpathSync(this.architecturePath)) {
            return null;
        }

        return this.runGit(['rev-parse', 'HEAD']);
    }

    /**
     * Get the paths that differ from the checkout's revision.
     */
    getCheckoutChanges(): string[] {
        return (this.runGit(['status', '--porcelain', '--', 'component']) ?? '')
            .split('\n')
            .filter((line) => line !== '');
    }

    /**
     * Get the components that the manifest declares.
     */
    getDeclaredComponents(): string[] {
        const components = this.readJson(this.manifestPath)['components'];

        return Array.isArray(components) ? components.map(String) : [];
    }

    /**
     * Get the adapters that the manifest declares for one component.
     */
    getDeclaredAdapters(component: string): string[] {
        return this.readAdapters()[component] ?? [];
    }

    /**
     * Get each declared adapter that no vector names, as `component.adapter`.
     */
    getUnknownAdapters(): string[] {
        return Object.entries(this.readAdapters()).flatMap(([component, adapters]) => {
            const known = this.getKnownComponents().includes(component)
                ? this.readVectors(component).map((vector) => VectorLoaderFixture.getAdapter(vector))
                : [];

            return adapters.filter((adapter) => !known.includes(adapter)).map((adapter) => `${component}.${adapter}`);
        });
    }

    /**
     * Get the components that have vectors in the architecture checkout.
     */
    getKnownComponents(): string[] {
        const directory = join(this.architecturePath, 'component');

        return readdirSync(directory)
            .filter((component): boolean => VectorLoaderFixture.isDirectory(join(directory, component, 'vectors')))
            .sort();
    }

    /**
     * Get the operation ids of one component that this port consumes: those for every port, and those of each
     * declared adapter.
     */
    getOperations(component: string): string[] {
        return this.readVectors(component)
            .filter((vector) => this.isConsumed(component, vector))
            .map((vector) => (typeof vector['operation'] === 'string' ? vector['operation'] : ''))
            .sort();
    }

    /**
     * Report whether this port consumes a vector file of one component.
     */
    private isConsumed(component: string, vector: Record<string, unknown>): boolean {
        const adapter = VectorLoaderFixture.getAdapter(vector);

        return adapter === null || this.getDeclaredAdapters(component).includes(adapter);
    }

    /**
     * Read every vector file of one component.
     */
    private readVectors(component: string): Record<string, unknown>[] {
        const directory = join(this.architecturePath, 'component', component, 'vectors');

        return readdirSync(directory)
            .filter((file) => file.endsWith('.json'))
            .map((file) => this.readJson(join(directory, file)));
    }

    /**
     * Read the adapters of the manifest, as a map of component to adapter names.
     */
    private readAdapters(): Record<string, string[]> {
        const adapters = this.readJson(this.manifestPath)['adapters'] ?? {};

        if (typeof adapters !== 'object' || Array.isArray(adapters) || !Object.values(adapters).every(Array.isArray)) {
            throw new Error('parity.json must map each component in `adapters` to a list of adapter names');
        }

        return adapters as Record<string, string[]>;
    }

    /**
     * Run a git command in the architecture checkout, and get its output, or null when the command fails.
     */
    private runGit(args: string[]): string | null {
        try {
            return execFileSync('git', ['-C', this.architecturePath, ...args], {
                encoding: 'utf8',
                env: VectorLoaderFixture.getGitEnvironment(),
                stdio: ['ignore', 'pipe', 'ignore'],
            }).trimEnd();
        } catch {
            return null;
        }
    }

    /**
     * Replace each fixture reference in an input with the path of a fresh copy of the fixture.
     */
    private resolveFixtures(component: string, input: unknown): unknown {
        if (Array.isArray(input)) {
            return input.map((value: unknown): unknown => this.resolveFixtures(component, value));
        }

        if (input === null || typeof input !== 'object') {
            return input;
        }

        const map = input as Record<string, unknown>;
        const keys = Object.keys(map);

        if (keys.length === 1 && keys[0] === 'fixture') {
            const source = join(this.architecturePath, 'component', component, 'fixtures', String(map['fixture']));
            const directory = mkdtempSync(join(tmpdir(), 'valkyrja-vector-'));
            const target = join(directory, basename(source));

            VectorLoaderFixture.removeOnExit(directory);
            copyFileSync(source, target);

            return target;
        }

        return Object.fromEntries(
            keys.map((key): [string, unknown] => [key, this.resolveFixtures(component, map[key])]),
        );
    }

    /**
     * Read a JSON file into a map.
     */
    private readJson(path: string): Record<string, unknown> {
        return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    }
}
