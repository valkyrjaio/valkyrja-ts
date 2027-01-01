/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readSync } from 'node:fs';

import type { FormatterContract } from '../Formatter/Contract/FormatterContract.ts';
import type { AnswerContract } from './Contract/AnswerContract.ts';
import type { QuestionContract } from './Contract/QuestionContract.ts';
import type { OutputContract } from '../Output/Contract/OutputContract.ts';
import { QuestionFormatter } from '../Formatter/QuestionFormatter.ts';
import { Message } from './Message.ts';
import { ObjectFactory } from '../../../Type/Object/Factory/ObjectFactory.ts';

export class Question extends Message implements QuestionContract {
    constructor(
        text: string,
        protected callable: (output: OutputContract, answer: AnswerContract) => OutputContract,
        protected answer: AnswerContract,
        formatter: FormatterContract | null = new QuestionFormatter(),
    ) {
        super(text, formatter);
    }

    getCallable(): (output: OutputContract, answer: AnswerContract) => OutputContract {
        return this.callable;
    }

    withCallable(callable: (output: OutputContract, answer: AnswerContract) => OutputContract): this {
        const clone = ObjectFactory.clone(this);
        clone.callable = callable;
        return clone;
    }

    getAnswer(): AnswerContract {
        return this.answer;
    }

    withAnswer(answer: AnswerContract): this {
        const clone = ObjectFactory.clone(this);
        clone.answer = answer;
        return clone;
    }

    ask(): AnswerContract {
        const answer = this.answer;
        const buffer = Buffer.alloc(1);
        const line: number[] = [];

        try {
            // A longer read would take bytes of the next line, and the next question needs them
            while (readSync(0, buffer, 0, 1, null) !== 0 && buffer.readUInt8() !== 0x0a) {
                line.push(buffer.readUInt8());
            }
        } catch {
            return answer;
        }

        // A character can take several bytes, so decode the line as a whole
        const response = Buffer.from(line).toString('utf8').trim();

        if (response === '') {
            return answer;
        }

        return answer.withUserResponse(response);
    }
}
