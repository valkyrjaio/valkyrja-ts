/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { OptionName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionName.ts';
import { OptionShortName } from '../../../../../../../src/Valkyrja/Cli/Routing/Constant/OptionShortName.ts';
import { SilentOptionParameter } from '../../../../../../../src/Valkyrja/Cli/Routing/Data/Option/SilentOptionParameter.ts';
import { OptionValueMode } from '../../../../../../../src/Valkyrja/Cli/Routing/Enum/OptionValueMode.ts';

describe('SilentOptionParameter', () => {
    it('exposes its name, short name, and a valueless mode', () => {
        const parameter = new SilentOptionParameter();

        expect(parameter.getName()).toBe(OptionName.SILENT);
        expect(parameter.getShortNames()).toStrictEqual([OptionShortName.SILENT]);
        expect(parameter.getValueMode()).toBe(OptionValueMode.NONE);
    });

    it('describes itself on the help page and carries no value', () => {
        const parameter = new SilentOptionParameter();

        expect(parameter.getDescription()).toBe('All output is suppressed');
        expect(parameter.getValueDisplayName()).toBe('');
        expect(parameter.getDefaultValue()).toBe('');
        expect(parameter.getValidValues()).toStrictEqual([]);
        expect(parameter.isProvided()).toBe(false);
    });
});
