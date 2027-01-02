/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorFailureException.ts';

import { Argument } from '../../../../../src/Valkyrja/Cli/Interaction/Argument/Argument.ts';
import { BackgroundColor } from '../../../../../src/Valkyrja/Cli/Interaction/Enum/BackgroundColor.ts';
import { ExitCode } from '../../../../../src/Valkyrja/Cli/Interaction/Enum/ExitCode.ts';
import { OptionType } from '../../../../../src/Valkyrja/Cli/Interaction/Enum/OptionType.ts';
import { Style } from '../../../../../src/Valkyrja/Cli/Interaction/Enum/Style.ts';
import { TextColor } from '../../../../../src/Valkyrja/Cli/Interaction/Enum/TextColor.ts';
import { BackgroundColorFormat } from '../../../../../src/Valkyrja/Cli/Interaction/Format/BackgroundColorFormat.ts';
import { Format } from '../../../../../src/Valkyrja/Cli/Interaction/Format/Format.ts';
import { StyleFormat } from '../../../../../src/Valkyrja/Cli/Interaction/Format/StyleFormat.ts';
import { TextColorFormat } from '../../../../../src/Valkyrja/Cli/Interaction/Format/TextColorFormat.ts';
import { Formatter } from '../../../../../src/Valkyrja/Cli/Interaction/Formatter/Formatter.ts';
import { InputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Input/Contract/InputContract.ts';
import { Input } from '../../../../../src/Valkyrja/Cli/Interaction/Input/Input.ts';
import { Answer } from '../../../../../src/Valkyrja/Cli/Interaction/Message/Answer.ts';
import { Message } from '../../../../../src/Valkyrja/Cli/Interaction/Message/Message.ts';
import { Option } from '../../../../../src/Valkyrja/Cli/Interaction/Option/Option.ts';
import { OutputContract } from '../../../../../src/Valkyrja/Cli/Interaction/Output/Contract/OutputContract.ts';

import { VectorAssertFixture } from '../../Vector/VectorAssertFixture.ts';

import type { ArgumentContract } from '../../../../../src/Valkyrja/Cli/Interaction/Argument/Contract/ArgumentContract.ts';
import type { FormatContract } from '../../../../../src/Valkyrja/Cli/Interaction/Format/Contract/FormatContract.ts';
import type { AnswerContract } from '../../../../../src/Valkyrja/Cli/Interaction/Message/Contract/AnswerContract.ts';
import type { MessageContract } from '../../../../../src/Valkyrja/Cli/Interaction/Message/Contract/MessageContract.ts';
import type { OptionContract } from '../../../../../src/Valkyrja/Cli/Interaction/Option/Contract/OptionContract.ts';
import type { AnswerVectorContract } from './Contract/AnswerVectorContract.ts';
import type { FormatVectorContract } from './Contract/FormatVectorContract.ts';
import type { InputVectorContract } from './Contract/InputVectorContract.ts';
import type { MessageVectorContract } from './Contract/MessageVectorContract.ts';
import type { OptionVectorContract } from './Contract/OptionVectorContract.ts';
import type { OutputVectorContract } from './Contract/OutputVectorContract.ts';

/**
 * Builds the interaction objects that the Cli vectors describe, and projects them to neutral data.
 */
export class InteractionVectorFixture {
    /**
     * Create one format, by the field that the vector gives.
     */
    static createFormat(format: FormatVectorContract): FormatContract {
        if (format.textColor !== undefined) {
            return new TextColorFormat(VectorAssertFixture.getNamedValue(TextColor, format.textColor));
        }

        if (format.backgroundColor !== undefined) {
            return new BackgroundColorFormat(
                VectorAssertFixture.getNamedValue(BackgroundColor, format.backgroundColor),
            );
        }

        if (format.style !== undefined) {
            return new StyleFormat(VectorAssertFixture.getNamedValue(Style, format.style));
        }

        if (format.setCode !== undefined && format.unsetCode !== undefined) {
            return new Format(format.setCode, format.unsetCode);
        }

        throw new VectorDefectException('The vector describes no known format');
    }

    /**
     * Create a formatter with each format, in order.
     */
    static createFormatter(formats: FormatVectorContract[]): Formatter {
        return new Formatter(...formats.map((format) => InteractionVectorFixture.createFormat(format)));
    }

    /**
     * Create one message, with a formatter when the vector gives formats.
     */
    static createMessage(message: string | MessageVectorContract): Message {
        if (typeof message === 'string') {
            return new Message(message);
        }

        return new Message(
            message.text,
            message.formats === undefined ? null : InteractionVectorFixture.createFormatter(message.formats),
        );
    }

    /**
     * Create one message for each message of the vector, in order.
     */
    static createMessages(messages: (string | MessageVectorContract)[] = []): Message[] {
        return messages.map((message) => InteractionVectorFixture.createMessage(message));
    }

    /**
     * Create one option for each option of the vector, in order.
     */
    static createOptions(options: OptionVectorContract[] = []): Option[] {
        return options.map(
            (option) =>
                new Option(option.name, option.value, VectorAssertFixture.getNamedValue(OptionType, option.type)),
        );
    }

    /**
     * Create an input, where a field that the vector does not give keeps the default of the port.
     */
    static createInput(input: InputVectorContract): Input {
        return new Input(
            input.caller,
            input.commandName,
            input.arguments?.map((value) => new Argument(value)),
            input.options === undefined ? undefined : InteractionVectorFixture.createOptions(input.options),
        );
    }

    /**
     * Create an answer, which has the user response only when the vector gives one.
     */
    static createAnswer(answer: AnswerVectorContract): Answer {
        const { validationAccepts, userResponse } = answer;
        const created = new Answer(
            answer.defaultResponse,
            validationAccepts === undefined ? undefined : (): boolean => validationAccepts,
            undefined,
            answer.text,
            undefined,
            answer.allowedResponses,
        );

        return userResponse === undefined ? created : created.withUserResponse(userResponse);
    }

    /**
     * Get the constructor arguments of an output, where a field that the vector does not give keeps the default.
     */
    static getOutputArguments(
        output: OutputVectorContract,
    ): [boolean | undefined, boolean | undefined, boolean | undefined, ExitCode | number | undefined, ...Message[]] {
        return [
            output.isInteractive,
            output.isQuiet,
            output.isSilent,
            typeof output.exitCode === 'string'
                ? VectorAssertFixture.getNamedValue(ExitCode, output.exitCode)
                : output.exitCode,
            ...InteractionVectorFixture.createMessages(output.messages),
        ];
    }

    /**
     * Write the messages of an output as many times as the vector says.
     */
    static writeMessages(output: OutputContract, times: number = 1): OutputContract {
        let written = output;

        for (let time = 0; time < times; time++) {
            written = written.writeMessages();
        }

        return written;
    }

    /**
     * Get an input that an operation returned, and fail the operation when the value is no input.
     */
    static requireInput(input: unknown): InputContract {
        if (!InputContract.instanceOf(input)) {
            throw new VectorOperationExceptionFixture('The operation returned a value that is not an input');
        }

        return input;
    }

    /**
     * Get an output that an operation returned, and fail the operation when the value is no output.
     */
    static requireOutput(output: unknown): OutputContract {
        if (!OutputContract.instanceOf(output)) {
            throw new VectorFailureException('The operation returned a value that is not an output');
        }

        return output;
    }

    /**
     * Project a format to its codes.
     */
    static projectFormat(format: FormatContract): { setCode: string; unsetCode: string } {
        return { setCode: format.getSetCode(), unsetCode: format.getUnsetCode() };
    }

    /**
     * Project arguments to the value of each one, in order.
     */
    static projectArguments(arguments_: ArgumentContract[]): string[] {
        return arguments_.map((argument) => argument.getValue());
    }

    /**
     * Project options to neutral data, in order.
     */
    static projectOptions(options: OptionContract[]): { name: string; value: string; type: string }[] {
        return options.map((option) => ({
            name: option.getName(),
            value: option.getValue(),
            type: option.getType(),
        }));
    }

    /**
     * Project an input to neutral data.
     */
    static projectInput(input: InputContract): Record<string, unknown> {
        return {
            caller: input.getCaller(),
            commandName: input.getCommandName(),
            arguments: InteractionVectorFixture.projectArguments(input.getArguments()),
            options: InteractionVectorFixture.projectOptions(input.getOptions()),
        };
    }

    /**
     * Project an answer to neutral data.
     */
    static projectAnswer(answer: AnswerContract): Record<string, unknown> {
        return {
            defaultResponse: answer.getDefaultResponse(),
            userResponse: answer.getUserResponse(),
            allowedResponses: answer.getAllowedResponses(),
            hasBeenAnswered: answer.hasBeenAnswered(),
        };
    }

    /**
     * Project an exit code to the name of its enum case, or to the code when no case holds it.
     */
    static projectExitCode(exitCode: ExitCode | number): string | number {
        return ExitCode[exitCode] ?? exitCode;
    }

    /**
     * Project messages to the text of each one, in order.
     */
    static projectMessages(messages: MessageContract[]): string[] {
        return messages.map((message) => message.getText());
    }
}
