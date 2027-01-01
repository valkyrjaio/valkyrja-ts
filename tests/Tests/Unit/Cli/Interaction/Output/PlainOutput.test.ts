/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Message } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { PlainOutput } from '../../../../../../src/Valkyrja/Cli/Interaction/Output/PlainOutput.ts';

const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

afterEach(() => stdoutSpy.mockClear());

describe('PlainOutput', () => {
    it('writes the text, and keeps the angle brackets', () => {
        new PlainOutput().writeMessage(new Message('Usage: run <name> [--force]'));

        expect(stdoutSpy).toHaveBeenCalledWith('Usage: run <name> [--force]');
    });
});
