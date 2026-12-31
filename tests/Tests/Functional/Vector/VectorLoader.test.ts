/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VectorLoaderFixture } from '../../Fixtures/Vector/VectorLoaderFixture.ts';

let path = '';
let loader: VectorLoaderFixture;

/**
 * Write a file below the temporary architecture directory.
 */
function write(file: string, content: unknown): void {
    mkdirSync(dirname(join(path, file)), { recursive: true });
    writeFileSync(join(path, file), typeof content === 'string' ? content : JSON.stringify(content));
}

/**
 * Run a git command in a directory, with an identity that needs no configuration.
 */
function git(directory: string, ...args: string[]): string {
    const options = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false'];

    return execFileSync('git', ['-C', directory, ...options, ...args], {
        encoding: 'utf8',
        env: VectorLoaderFixture.getGitEnvironment(),
    }).trimEnd();
}

/**
 * Create a repository in a directory, and commit every file of the directory.
 */
function commit(directory: string): void {
    git(directory, 'init', '--quiet');
    git(directory, 'add', '.');
    git(directory, 'commit', '--quiet', '--message', 'Add the vectors');
}

describe('VectorLoaderFixture', () => {
    beforeEach(() => {
        path = mkdtempSync(join(tmpdir(), 'valkyrja-loader-'));
        loader = new VectorLoaderFixture(path, join(path, 'parity.json'));

        write('component/sample/fixtures/directory/file.txt', 'content');
        write('component/sample/vectors/thing.run.json', {
            operation: 'sample.thing.run',
            cases: [
                { id: 'no-input', expect: 1 },
                {
                    id: 'fixtures',
                    input: { file: { fixture: 'directory/file.txt' }, list: [{ a: 1 }, null, 'text'] },
                    fails: true,
                },
            ],
        });
        write('component/undocumented/README.md', '');
        vi.stubEnv(VectorLoaderFixture.PATH_VARIABLE, path);
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
        rmSync(path, { recursive: true, force: true });
    });

    it('requires the path of an architecture checkout', () => {
        for (const value of [undefined, '', join(path, 'missing'), join(path, 'component')]) {
            vi.stubEnv(VectorLoaderFixture.PATH_VARIABLE, value);

            expect(() => VectorLoaderFixture.fromEnvironment()).toThrow('Set VALKYRJA_VECTORS_PATH');
        }
    });

    it('provides each case with a fresh copy of its fixture', () => {
        const [first, second] = VectorLoaderFixture.provide('sample.thing.run');
        const { file, list } = second?.input as { file: string; list: unknown[] };

        expect(first).toStrictEqual({ id: 'no-input', expect: 1, compare: 'exact', declared: false });
        expect(second).toMatchObject({ id: 'fixtures', fails: true, compare: 'exact', declared: false });
        expect(list).toStrictEqual([{ a: 1 }, null, 'text']);
        expect(basename(file)).toBe('file.txt');
        expect(file.startsWith(path)).toBe(false);
        expect(readFileSync(file, 'utf8')).toBe('content');
    });

    it('provides the comparison of the vector file', () => {
        write('component/sample/vectors/thing.run.json', { compare: 'subset', cases: [{ id: 'a' }] });

        expect(VectorLoaderFixture.provide('sample.thing.run')).toStrictEqual([
            { id: 'a', compare: 'subset', declared: false },
        ]);
    });

    it.each([{}, { cases: [] }])('rejects a vector file without cases, for %j', (vector) => {
        write('component/sample/vectors/thing.run.json', vector);

        expect(() => VectorLoaderFixture.provide('sample.thing.run')).toThrow('holds no cases');
    });

    it.each([
        { components: ['sample'], declared: true },
        { components: ['other'], declared: false },
    ])('marks a case with whether the manifest declares its component, for %j', ({ components, declared }) => {
        write('parity.json', { components });

        expect(loader.getCases('sample.thing.run').map((vectorCase) => vectorCase.declared)).toStrictEqual([
            declared,
            declared,
        ]);
    });

    it('rejects an operation without vectors', () => {
        expect(() => VectorLoaderFixture.provide('sample.thing.missing')).toThrow(
            'No vectors exist for the operation `sample.thing.missing`',
        );
    });

    it('removes every fixture copy when the process ends', async () => {
        const on = vi.spyOn(process, 'on').mockReturnThis();

        // A fresh module holds no copies yet, so its first copy registers the removal.
        vi.resetModules();

        const module = await import('../../Fixtures/Vector/VectorLoaderFixture.ts');
        const copies = [1, 2].map((): string => {
            const input = module.VectorLoaderFixture.provide('sample.thing.run')[1]?.input;

            return (input as { file: string }).file;
        });
        const exits = on.mock.calls.filter(([event]) => String(event) === 'exit');

        expect(exits).toHaveLength(1);
        expect(copies.map((copy) => existsSync(copy))).toStrictEqual([true, true]);

        (exits[0]?.[1] as () => void)();

        expect(copies.map((copy) => existsSync(dirname(copy)))).toStrictEqual([false, false]);
    });

    it('reads the manifest', () => {
        write('parity.json', { vectors: 'abc', components: ['sample'] });

        expect(loader.getPinnedRevision()).toBe('abc');
        expect(loader.getDeclaredComponents()).toStrictEqual(['sample']);
    });

    it('reads a manifest with no pin and no components', () => {
        write('parity.json', {});

        expect(loader.getPinnedRevision()).toBe('');
        expect(loader.getDeclaredComponents()).toStrictEqual([]);
    });

    it('lists the components and the operations that have vectors', () => {
        write('component/sample/vectors/README.md', '');
        write('component/sample/vectors/other.json', {});

        expect(loader.getKnownComponents()).toStrictEqual(['sample']);
        expect(loader.getOperations('sample')).toStrictEqual(['', 'sample.thing.run']);
    });

    it('runs the vectors of a declared adapter only', () => {
        const vector = { operation: 'sample.cloud.run', adapter: 'cloud', cases: [{ id: 'a', expect: 1 }] };

        write('component/sample/vectors/cloud.run.json', vector);

        for (const manifest of [{}, { adapters: {} }, { adapters: { sample: ['other'], another: ['cloud'] } }]) {
            write('parity.json', manifest);

            expect(loader.getOperations('sample')).toStrictEqual(['sample.thing.run']);
            expect(() => loader.getCases('sample.cloud.run')).toThrow('parity.json does not declare');
        }

        write('parity.json', { adapters: { sample: ['cloud'] } });

        expect(loader.getOperations('sample')).toStrictEqual(['sample.cloud.run', 'sample.thing.run']);
        expect(loader.getCases('sample.cloud.run')).toHaveLength(1);
    });

    it('lists the declared adapters that no vector names', () => {
        write('component/sample/vectors/cloud.run.json', { operation: 'sample.cloud.run', adapter: 'cloud' });
        write('parity.json', { adapters: { sample: ['cloud', 'other'], missing: ['cloud'] } });

        expect(loader.getUnknownAdapters()).toStrictEqual(['sample.other', 'missing.cloud']);
    });

    it.each(['cloud', ['cloud'], { sample: 'cloud' }])('rejects a manifest with the adapters %j', (adapters) => {
        write('parity.json', { adapters });

        expect(() => loader.getDeclaredAdapters('sample')).toThrow('parity.json must map each component');
    });

    it('rejects a vector file whose adapter is not a string', () => {
        write('component/sample/vectors/cloud.run.json', { adapter: ['cloud'] });

        expect(() => loader.getOperations('sample')).toThrow('must be a string');
    });

    it('reports no revision for a directory that is not a checkout of its own', () => {
        expect(loader.getCheckoutRevision()).toBeNull();
        expect(loader.getCheckoutChanges()).toStrictEqual([]);

        commit(path);

        expect(new VectorLoaderFixture(join(path, 'component'), '').getCheckoutRevision()).toBeNull();
    });

    it('reports the revision and the local changes of a checkout', () => {
        commit(path);

        expect(loader.getCheckoutRevision()).toBe(git(path, 'rev-parse', 'HEAD'));
        expect(loader.getCheckoutChanges()).toStrictEqual([]);

        write('component/sample/vectors/thing.run.json', {});

        expect(loader.getCheckoutChanges()).toStrictEqual([' M component/sample/vectors/thing.run.json']);
    });

    it('reads its own checkout when the environment names another repository', () => {
        commit(path);
        vi.stubEnv('GIT_DIR', join(path, 'missing'));

        expect(loader.getCheckoutRevision()).toBe(git(path, 'rev-parse', 'HEAD'));
    });
});
