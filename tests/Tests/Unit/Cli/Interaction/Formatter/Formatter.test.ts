/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { TextColor, textColorDefault } from '../../../../../../src/Valkyrja/Cli/Interaction/Enum/TextColor.ts';
import { TextColorFormat } from '../../../../../../src/Valkyrja/Cli/Interaction/Format/TextColorFormat.ts';
import { FormatterContract } from '../../../../../../src/Valkyrja/Cli/Interaction/Formatter/Contract/FormatterContract.ts';
import { Formatter } from '../../../../../../src/Valkyrja/Cli/Interaction/Formatter/Formatter.ts';

import { InteractionVectorFixture } from '../../../../Fixtures/Cli/Vector/InteractionVectorFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { FormatVectorContract } from '../../../../Fixtures/Cli/Vector/Contract/FormatVectorContract.ts';

describe('Formatter', () => {
    it('returns the text unchanged when there are no formats', () => {
        const formatter = new Formatter();

        expect(formatter.getFormats()).toHaveLength(0);
        expect(formatter.formatText('hello')).toBe('hello');
    });

    it('wraps the text with the set and unset codes of its formats', () => {
        const formatter = new Formatter(new TextColorFormat(TextColor.RED));

        const set = String(TextColor.RED);
        const unset = String(textColorDefault());

        expect(formatter.formatText('hello')).toBe(`\x1b[${set}mhello\x1b[${unset}m`);
    });

    it('withFormats returns an immutable clone with the new formats', () => {
        const formatter = new Formatter();
        const next = formatter.withFormats(new TextColorFormat(TextColor.GREEN));

        expect(next).not.toBe(formatter);
        expect(formatter.getFormats()).toHaveLength(0);
        expect(next.getFormats()).toHaveLength(1);
    });

    it('instanceOf is true for a Formatter and false otherwise', () => {
        expect(FormatterContract.instanceOf(new Formatter())).toBe(true);
        expect(FormatterContract.instanceOf(null)).toBe(false);
        expect(FormatterContract.instanceOf({})).toBe(false);
    });

    it.for(VectorLoaderFixture.provide('cli.interaction.formatter.formatter.format-text'))(
        'format-text: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { formats, text } = input as { formats: FormatVectorContract[]; text: string };
                return new Formatter(
                    ...formats.map((format) => InteractionVectorFixture.createFormat(format)),
                ).formatText(text);
            });
        },
    );
});
