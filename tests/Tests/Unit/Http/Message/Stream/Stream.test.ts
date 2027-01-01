/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Mode } from '../../../../../../src/Valkyrja/Http/Message/Stream/Enum/Mode.ts';
import { Stream } from '../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { HttpStreamInvalidLengthException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamInvalidLengthException.ts';
import { HttpStreamStreamSeekException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamStreamSeekException.ts';
import { HttpStreamStreamTellException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamStreamTellException.ts';
import { HttpStreamUnreadableStreamException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamUnreadableStreamException.ts';
import { HttpStreamUnseekableStreamException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamUnseekableStreamException.ts';
import { HttpStreamUnwritableStreamException } from '../../../../../../src/Valkyrja/Http/Message/Stream/Throwable/Exception/HttpStreamUnwritableStreamException.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { VectorStepContract } from '../../../../Fixtures/Vector/Contract/VectorStepContract.ts';

/**
 * Build the stream that a vector input names, run its steps, and project each result.
 */
function runStreamVector(input: unknown): unknown[] {
    const { mode, steps } = input as { mode?: string; steps: VectorStepContract[] };
    const stream = mode === undefined ? new Stream() : new Stream('', VectorAssertFixture.getNamedValue(Mode, mode));

    return VectorAssertFixture.runVectorSteps(stream, steps, (call, result): unknown => {
        if (call === 'detach') {
            return result !== null;
        }

        if (call === 'getMetadata') {
            return Object.keys(result as Record<string, unknown>).length;
        }

        return result ?? null;
    });
}

describe('Stream', () => {
    it('holds the bytes of a buffer', () => {
        const bytes = Buffer.from([0x89, 0x50, 0xff, 0x00]);

        expect(new Stream(bytes).detach()).toStrictEqual(bytes);
    });

    it('reads its contents and reports its size', () => {
        const stream = new Stream('hello');

        expect(stream.getSize()).toBe(5);
        expect(stream.toString()).toBe('hello');
    });

    it('reads a fixed length and tracks the position', () => {
        const stream = new Stream('hello world');

        expect(stream.read(5)).toBe('hello');
        expect(stream.tell()).toBe(5);
        expect(stream.getContents()).toBe(' world');
        expect(stream.eof()).toBe(true);
    });

    it('throws when reading a negative length', () => {
        expect(() => new Stream('hello').read(-1)).toThrow(
            new HttpStreamInvalidLengthException('Invalid length of -1 provided. Length must be greater than 0'),
        );
    });

    it('writes at the current position and returns the byte count', () => {
        const stream = new Stream('hello');
        stream.rewind();

        expect(stream.write('HE')).toBe(2);
        expect(stream.toString()).toBe('HEllo');
    });

    it('seeks with each whence and rejects out-of-range offsets', () => {
        const stream = new Stream('hello world');

        stream.seek(6);
        expect(stream.getContents()).toBe('world');

        stream.seek(0);
        stream.seek(2, 1);
        expect(stream.tell()).toBe(2);

        stream.seek(-1, 2);
        expect(stream.tell()).toBe(stream.getSize() - 1);

        expect(() => {
            stream.seek(-1);
        }).toThrow(HttpStreamStreamSeekException);
        expect(stream.tell()).toBe(stream.getSize() - 1);
    });

    it.each([-1, 3])('rejects the unknown whence %d', (whence) => {
        expect(() => {
            new Stream('hello').seek(0, whence);
        }).toThrow(HttpStreamStreamSeekException);
    });

    it('seeks past the end and fills the gap on the next write', () => {
        const stream = new Stream('abc');

        stream.seek(5);
        expect(stream.tell()).toBe(5);
        expect(stream.eof()).toBe(true);
        expect(stream.read(1)).toBe('');
        expect(stream.getContents()).toBe('');
        expect(stream.tell()).toBe(5);
        expect(stream.getSize()).toBe(3);

        expect(stream.write('Z')).toBe(1);
        expect(stream.tell()).toBe(6);
        expect(stream.toString()).toBe('abc\0\0Z');
    });

    it.each([
        [Mode.WRITE_END, 'helloX'],
        [Mode.WRITE_READ_END, 'helloX'],
        [Mode.WRITE_READ, 'Xello'],
    ])('writes after a rewind in the mode %s', (mode, contents) => {
        const stream = new Stream('hello', mode);

        stream.rewind();
        stream.write('X');

        expect(stream.detach()?.toString('utf8')).toBe(contents);
    });

    it('exposes its metadata', () => {
        const stream = new Stream('hello');

        expect(stream.getMetadata()).toStrictEqual({ seekable: true, mode: Mode.WRITE_READ });
        expect(stream.getMetadataItem('seekable')).toBe(true);
        expect(stream.getMetadataItem('missing')).toBeNull();
    });

    it('detaches its buffer and then reports closed state', () => {
        const stream = new Stream('hello');

        expect(stream.detach()?.toString('utf8')).toBe('hello');
        expect(stream.detach()).toBeNull();
    });

    it('clears its state when closed', () => {
        const stream = new Stream('hello');
        stream.close();

        expect(stream.getSize()).toBe(0);
        expect(stream.eof()).toBe(true);
        expect(stream.isSeekable()).toBe(false);
        expect(stream.getMetadata()).toStrictEqual({});
        expect(() => stream.tell()).toThrow(HttpStreamStreamTellException);
        expect(() => {
            stream.seek(0);
        }).toThrow(HttpStreamUnseekableStreamException);
    });

    it('enforces read-only and write-only modes', () => {
        const readOnly = new Stream('hello', Mode.READ);
        expect(readOnly.isWritable()).toBe(false);
        expect(() => readOnly.write('x')).toThrow(HttpStreamUnwritableStreamException);

        const writeOnly = new Stream('hello', Mode.WRITE);
        expect(writeOnly.isReadable()).toBe(false);
        expect(() => writeOnly.read(1)).toThrow(HttpStreamUnreadableStreamException);
        expect(writeOnly.toString()).toBe('');
    });

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.close'))(
        'close: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.detach'))(
        'detach: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.eof'))('eof: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
    });

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.get-contents'))(
        'get-contents: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.get-metadata-item'))(
        'get-metadata-item: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.get-size'))(
        'get-size: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.is-readable'))(
        'is-readable: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.is-seekable'))(
        'is-seekable: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.is-writable'))(
        'is-writable: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.read'))('read: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
    });

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.rewind'))(
        'rewind: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.seek'))('seek: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
    });

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.tell'))('tell: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
    });

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.to-string'))(
        'to-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.stream.stream.write'))(
        'write: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, runStreamVector);
        },
    );
});
