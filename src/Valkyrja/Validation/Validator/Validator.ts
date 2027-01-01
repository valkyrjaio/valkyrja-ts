/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ValidationRuleFailureException } from '../Throwable/Exception/ValidationRuleFailureException.ts';
import type { RuleContract } from '../Rule/Contract/RuleContract.ts';
import type { ValidatorContract } from './Contract/ValidatorContract.ts';

export class Validator implements ValidatorContract {
    protected errorMessages: Record<string, string> = {};

    constructor(protected rules: Record<string, RuleContract[]> = {}) {}

    setRules(rules: Record<string, RuleContract[]>): void {
        this.rules = rules;
    }

    isValid(): boolean {
        this.errorMessages = {};

        for (const [subject, subjectRules] of Object.entries(this.rules)) {
            for (const rule of subjectRules) {
                this.validateRule(rule, subject);
            }
        }

        return Object.keys(this.errorMessages).length === 0;
    }

    getErrorMessages(): Record<string, string> {
        return this.errorMessages;
    }

    hasFirstErrorMessage(): boolean {
        return Object.keys(this.errorMessages).length > 0;
    }

    getFirstErrorMessage(): string {
        return Object.values(this.errorMessages)[0] ?? '';
    }

    protected validateRule(rule: RuleContract, subject: string): void {
        try {
            rule.validate();
        } catch (e) {
            if (!(e instanceof ValidationRuleFailureException)) {
                throw e;
            }

            this.errorMessages[subject] = `${subject}: ${e.message}`;
        }
    }
}
