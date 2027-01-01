/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Header } from '../../../../../../src/Valkyrja/Cli/Interaction/Message/Header.ts';

import type { RouteContract } from '../../../../../../src/Valkyrja/Cli/Routing/Data/Contract/RouteContract.ts';

const route = {
    getDescription: (): string => 'route description',
    getName: (): string => 'route:name',
} as unknown as RouteContract;

afterEach(() => {
    vi.restoreAllMocks();
});

describe('Header', () => {
    it('frames each line of the header, and each line of a longer icon', () => {
        const header = new Header(
            'App',
            '1.0.0',
            route,
            'ICON 1\nICON 2',
            '2.0.0',
            'today',
            'v20',
            '/project',
            'custom description',
            'custom:command',
        );

        expect(header.getText()).toBe(
            [
                '╭── App v1.0.0',
                '│',
                '│   ICON 1',
                '│   ICON 2',
                '│',
                '│   Built on Valkyrja v2.0.0 (date: today)',
                '│   Running on Node v20',
                '│   /project',
                '╰── custom description · custom:command',
            ].join('\n'),
        );
    });

    it('shows the working directory when no project root is provided', () => {
        vi.spyOn(process, 'cwd').mockReturnValue('/working/directory');

        expect(new Header('App', '1.0.0', route).getText()).toContain('│   /working/directory\n');
    });

    it('falls back to the route description and name when not provided', () => {
        const header = new Header('App', '1.0.0', route);

        const text = header.getText();

        expect(text).toContain('╭── App v1.0.0');
        expect(text).toContain('route description · route:name');
    });

    it('uses explicit action description, command name, and project root when provided', () => {
        const header = new Header(
            'App',
            '1.0.0',
            route,
            'ICON',
            '2.0.0',
            'today',
            'v20',
            '/project',
            'custom description',
            'custom:command',
        );

        const text = header.getText();

        expect(text).toContain('│   /project');
        expect(text).toContain('custom description · custom:command');
        expect(text).toContain('Built on Valkyrja v2.0.0 (date: today)');
        expect(text).toContain('Running on Node v20');
    });

    it('returns immutable clones from each wither', () => {
        const header = new Header('App', '1.0.0', route);

        expect(header.withAppName('Other').getText()).toContain('╭── Other');
        expect(header.withAppVersion('9.9.9').getText()).toContain('v9.9.9');
        expect(header.withIcon('NEWICON').getText()).toContain('│   NEWICON');
        expect(header.withValkyrjaVersion('3.3.3').getText()).toContain('Built on Valkyrja v3.3.3');
        expect(header.withValkyrjaBuildDate('tomorrow').getText()).toContain('date: tomorrow');
        expect(header.withNodeVersion('v22').getText()).toContain('Running on Node v22');
        expect(header.withProjectRoot('/root').getText()).toContain('│   /root');
        expect(header.withActionDescription('did a thing').getText()).toContain('did a thing ·');
        expect(header.withCommandName('the:command').getText()).toContain('· the:command');
    });
});
