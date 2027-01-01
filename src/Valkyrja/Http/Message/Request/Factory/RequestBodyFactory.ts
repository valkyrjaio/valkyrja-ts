/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { IncomingMessage } from 'node:http';

import { ContentTypeValue } from '../../Constant/ContentTypeValue.ts';
import { UploadError } from '../../File/Enum/UploadError.ts';
import { UploadedFileFactory } from '../../File/Factory/UploadedFileFactory.ts';
import { UploadedFileUploadErrorException } from '../../File/Throwable/Exception/UploadedFileUploadErrorException.ts';
import { ParamFactory } from '../../Param/Factory/ParamFactory.ts';
import { Stream } from '../../Stream/Stream.ts';
import { ParsedRequestBody } from '../Data/ParsedRequestBody.ts';
import { HttpRequestBodyTooLargeException } from '../Throwable/Exception/HttpRequestBodyTooLargeException.ts';
import { HttpRequestIncompleteBodyException } from '../Throwable/Exception/HttpRequestIncompleteBodyException.ts';
import { HttpRequestInvalidFormBodyException } from '../Throwable/Exception/HttpRequestInvalidFormBodyException.ts';

import type { UploadedFileContract } from '../../File/Contract/UploadedFileContract.ts';

export abstract class RequestBodyFactory {
    /**
     * Read the bytes of the body of a node request.
     *
     * @throws HttpRequestBodyTooLargeException when the body holds more bytes than the limit
     * @throws HttpRequestIncompleteBodyException when the client breaks off
     */
    static async fromNodeRequest(req: IncomingMessage, limit: number): Promise<Uint8Array> {
        if (Number(req.headers['content-length'] ?? 0) > limit) {
            throw this.getTooLargeException(limit);
        }

        const chunks: Buffer[] = [];
        let size = 0;

        try {
            // A destroyed request closes its socket, and no response can leave then
            for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
                size += chunk.length;

                if (size > limit) {
                    throw this.getTooLargeException(limit);
                }

                chunks.push(chunk);
            }
        } catch (error) {
            if (error instanceof Error && 'code' in error && error.code === 'ECONNRESET') {
                throw new HttpRequestIncompleteBodyException('The client broke off', { cause: error });
            }

            throw error;
        }

        return Buffer.concat(chunks, size);
    }

    /**
     * Get the form and the files of a body, which are empty for a body that holds no form.
     *
     * @throws HttpRequestInvalidFormBodyException when the body is not the form that the media type names
     */
    static async getParsed(contentType: string, body: Uint8Array): Promise<ParsedRequestBody> {
        if (body.length === 0 || !this.isForm(contentType)) {
            return new ParsedRequestBody();
        }

        const params: [string, string][] = [];
        const files: [string, UploadedFileContract][] = [];

        for (const [name, value] of await this.getFormData(contentType, body)) {
            if (typeof value === 'string') {
                params.push([name, value]);
            } else {
                files.push([name, await this.getUploadedFile(value)]);
            }
        }

        return new ParsedRequestBody(ParamFactory.getGrouped(params), ParamFactory.getGrouped(files));
    }

    protected static isForm(contentType: string): boolean {
        const mediaType = contentType.replace(/;.*$/s, '').trim().toLowerCase();

        return mediaType === ContentTypeValue.APPLICATION_X_WWW_FORM || mediaType === ContentTypeValue.MULTIPART_FORM_DATA;
    }

    protected static async getFormData(contentType: string, body: Uint8Array): Promise<FormData> {
        try {
            return await new Response(body as Uint8Array<ArrayBuffer>, {
                headers: { 'content-type': contentType },
            }).formData();
        } catch (error) {
            throw new HttpRequestInvalidFormBodyException('The request body is not a valid form', { cause: error });
        }
    }

    protected static async getUploadedFile(file: File): Promise<UploadedFileContract> {
        // A browser sends a part with no name and no bytes for a file input that the user left empty
        if (file.name === '' && file.size === 0) {
            return UploadedFileFactory.create({ error: new UploadedFileUploadErrorException(UploadError.NO_FILE) });
        }

        return UploadedFileFactory.create({
            stream: new Stream(Buffer.from(await file.arrayBuffer())),
            size: file.size,
            fileName: file.name,
            mediaType: file.type,
        });
    }

    protected static getTooLargeException(limit: number): HttpRequestBodyTooLargeException {
        return new HttpRequestBodyTooLargeException(`The request body holds more than ${String(limit)} bytes`);
    }
}
