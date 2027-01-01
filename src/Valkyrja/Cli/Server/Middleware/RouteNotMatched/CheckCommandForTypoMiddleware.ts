/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { InputContract } from '../../../Interaction/Input/Contract/InputContract.ts';
import { Answer } from '../../../Interaction/Message/Answer.ts';
import type { AnswerContract } from '../../../Interaction/Message/Contract/AnswerContract.ts';
import { NewLine } from '../../../Interaction/Message/NewLine.ts';
import { Question } from '../../../Interaction/Message/Question.ts';
import type { OutputContract } from '../../../Interaction/Output/Contract/OutputContract.ts';
import type { RouteNotMatchedMiddlewareContract } from '../../../Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts';
import type { RouteNotMatchedHandlerContract } from '../../../Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { RouteCollectionContract } from '../../../Routing/Collection/Contract/RouteCollectionContract.ts';
import type { RouteContract } from '../../../Routing/Data/Contract/RouteContract.ts';
import type { RouterContract } from '../../../Routing/Dispatcher/Contract/RouterContract.ts';

export class CheckCommandForTypoMiddleware implements RouteNotMatchedMiddlewareContract {
    protected matchedRoute: RouteContract | null = null;

    constructor(
        protected router: RouterContract,
        protected collection: RouteCollectionContract,
        protected defaultAnswer: string = 'no',
    ) {}

    routeNotMatched(
        input: InputContract,
        output: OutputContract,
        handler: RouteNotMatchedHandlerContract,
    ): OutputContract {
        const routeOrOutput = this.checkCommandNameForTypo(input, output);

        if (this.isRouteContract(routeOrOutput)) {
            output = this.router.dispatch(input.withCommandName(routeOrOutput.getName()));
        }

        return handler.routeNotMatched(input, output);
    }

    protected checkCommandNameForTypo(input: InputContract, output: OutputContract): RouteContract | OutputContract {
        const name = input.getCommandName();
        const commands = Object.values(this.collection.all()).filter((command) => {
            const percent = this.similarText(command.getName(), name);
            return percent >= 60;
        });

        if (commands.length > 0) {
            return this.askToRunSimilarCommands(output, commands);
        }

        return output;
    }

    protected askToRunSimilarCommands(
        output: OutputContract,
        commands: RouteContract[],
    ): RouteContract | OutputContract {
        const commandNames = commands.map((c) => c.getName());

        output = output
            .withAddedMessages(
                new NewLine(),
                new Question(
                    'Did you mean to run one of the following commands?',
                    (out, answer): OutputContract => this.questionCallback(out, answer, commands),
                    new Answer(this.defaultAnswer, null, false, 'You answered: `%s`', null, commandNames),
                ),
            )
            .writeMessages();

        return this.matchedRoute ?? output;
    }

    protected questionCallback(
        output: OutputContract,
        answer: AnswerContract,
        commands: RouteContract[],
    ): OutputContract {
        const response = answer.getUserResponse();
        this.matchedRoute = response !== 'no' ? this.getMatchedRoute(commands, response) : null;
        return output;
    }

    protected getMatchedRoute(commands: RouteContract[], response: string): RouteContract | null {
        return commands.find((c) => c.getName() === response) ?? null;
    }

    /**
     * Get the percentage of the characters that two texts share in the same order.
     */
    protected similarText(a: string, b: string): number {
        if (a === '' || b === '') {
            return 0;
        }

        return ((2 * this.countSharedCharacters(a, b)) / (a.length + b.length)) * 100;
    }

    /**
     * Count the longest shared run of characters, and the shared characters on each side of it.
     */
    protected countSharedCharacters(a: string, b: string): number {
        let length = 0;
        let startA = 0;
        let startB = 0;

        for (let i = 0; i < a.length; i++) {
            for (let j = 0; j < b.length; j++) {
                let run = 0;

                while (i + run < a.length && a[i + run] === b[j + run]) {
                    run++;
                }

                if (run > length) {
                    length = run;
                    startA = i;
                    startB = j;
                }
            }
        }

        if (length === 0) {
            return 0;
        }

        return (
            length +
            this.countSharedCharacters(a.slice(0, startA), b.slice(0, startB)) +
            this.countSharedCharacters(a.slice(startA + length), b.slice(startB + length))
        );
    }

    protected isRouteContract(value: RouteContract | OutputContract): value is RouteContract {
        return 'getHandler' in value;
    }
}
