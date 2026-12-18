/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { StatusText } from './StatusText.ts';

export enum StatusCode {
    CONTINUE = 100,
    SWITCHING_PROTOCOLS = 101,
    PROCESSING = 102,
    EARLY_HINTS = 103,
    OK = 200,
    CREATED = 201,
    ACCEPTED = 202,
    NON_AUTHORITATIVE_INFORMATION = 203,
    NO_CONTENT = 204,
    RESET_CONTENT = 205,
    PARTIAL_CONTENT = 206,
    MULTI_STATUS = 207,
    ALREADY_REPORTED = 208,
    IM_USED = 226,
    MULTIPLE_CHOICES = 300,
    MOVED_PERMANENTLY = 301,
    FOUND = 302,
    SEE_OTHER = 303,
    NOT_MODIFIED = 304,
    USE_PROXY = 305,
    TEMPORARY_REDIRECT = 307,
    PERMANENT_REDIRECT = 308,
    BAD_REQUEST = 400,
    UNAUTHORIZED = 401,
    PAYMENT_REQUIRED = 402,
    FORBIDDEN = 403,
    NOT_FOUND = 404,
    METHOD_NOT_ALLOWED = 405,
    NOT_ACCEPTABLE = 406,
    PROXY_AUTHENTICATION_REQUIRED = 407,
    REQUEST_TIMEOUT = 408,
    CONFLICT = 409,
    GONE = 410,
    LENGTH_REQUIRED = 411,
    PRECONDITION_FAILED = 412,
    PAYLOAD_TOO_LARGE = 413,
    URI_TOO_LONG = 414,
    UNSUPPORTED_MEDIA_TYPE = 415,
    RANGE_NOT_SATISFIABLE = 416,
    EXPECTATION_FAILED = 417,
    I_AM_A_TEAPOT = 418,
    MISDIRECTED_REQUEST = 421,
    UNPROCESSABLE_ENTITY = 422,
    LOCKED = 423,
    FAILED_DEPENDENCY = 424,
    TOO_EARLY = 425,
    UPGRADE_REQUIRED = 426,
    PRECONDITION_REQUIRED = 428,
    TOO_MANY_REQUESTS = 429,
    REQUEST_HEADER_FIELDS_TOO_LARGE = 431,
    UNAVAILABLE_FOR_LEGAL_REASONS = 451,
    INTERNAL_SERVER_ERROR = 500,
    NOT_IMPLEMENTED = 501,
    BAD_GATEWAY = 502,
    SERVICE_UNAVAILABLE = 503,
    GATEWAY_TIMEOUT = 504,
    HTTP_VERSION_NOT_SUPPORTED = 505,
    VARIANT_ALSO_NEGOTIATES = 506,
    INSUFFICIENT_STORAGE = 507,
    LOOP_DETECTED = 508,
    NOT_EXTENDED_OBSOLETED = 510,
    NETWORK_AUTHENTICATION_REQUIRED = 511,
}

const statusCodeToText: Record<StatusCode, StatusText> = {
    [StatusCode.CONTINUE]: StatusText.CONTINUE,
    [StatusCode.SWITCHING_PROTOCOLS]: StatusText.SWITCHING_PROTOCOLS,
    [StatusCode.PROCESSING]: StatusText.PROCESSING,
    [StatusCode.EARLY_HINTS]: StatusText.EARLY_HINTS,
    [StatusCode.OK]: StatusText.OK,
    [StatusCode.CREATED]: StatusText.CREATED,
    [StatusCode.ACCEPTED]: StatusText.ACCEPTED,
    [StatusCode.NON_AUTHORITATIVE_INFORMATION]: StatusText.NON_AUTHORITATIVE_INFORMATION,
    [StatusCode.NO_CONTENT]: StatusText.NO_CONTENT,
    [StatusCode.RESET_CONTENT]: StatusText.RESET_CONTENT,
    [StatusCode.PARTIAL_CONTENT]: StatusText.PARTIAL_CONTENT,
    [StatusCode.MULTI_STATUS]: StatusText.MULTI_STATUS,
    [StatusCode.ALREADY_REPORTED]: StatusText.ALREADY_REPORTED,
    [StatusCode.IM_USED]: StatusText.IM_USED,
    [StatusCode.MULTIPLE_CHOICES]: StatusText.MULTIPLE_CHOICES,
    [StatusCode.MOVED_PERMANENTLY]: StatusText.MOVED_PERMANENTLY,
    [StatusCode.FOUND]: StatusText.FOUND,
    [StatusCode.SEE_OTHER]: StatusText.SEE_OTHER,
    [StatusCode.NOT_MODIFIED]: StatusText.NOT_MODIFIED,
    [StatusCode.USE_PROXY]: StatusText.USE_PROXY,
    [StatusCode.TEMPORARY_REDIRECT]: StatusText.TEMPORARY_REDIRECT,
    [StatusCode.PERMANENT_REDIRECT]: StatusText.PERMANENT_REDIRECT,
    [StatusCode.BAD_REQUEST]: StatusText.BAD_REQUEST,
    [StatusCode.UNAUTHORIZED]: StatusText.UNAUTHORIZED,
    [StatusCode.PAYMENT_REQUIRED]: StatusText.PAYMENT_REQUIRED,
    [StatusCode.FORBIDDEN]: StatusText.FORBIDDEN,
    [StatusCode.NOT_FOUND]: StatusText.NOT_FOUND,
    [StatusCode.METHOD_NOT_ALLOWED]: StatusText.METHOD_NOT_ALLOWED,
    [StatusCode.NOT_ACCEPTABLE]: StatusText.NOT_ACCEPTABLE,
    [StatusCode.PROXY_AUTHENTICATION_REQUIRED]: StatusText.PROXY_AUTHENTICATION_REQUIRED,
    [StatusCode.REQUEST_TIMEOUT]: StatusText.REQUEST_TIMEOUT,
    [StatusCode.CONFLICT]: StatusText.CONFLICT,
    [StatusCode.GONE]: StatusText.GONE,
    [StatusCode.LENGTH_REQUIRED]: StatusText.LENGTH_REQUIRED,
    [StatusCode.PRECONDITION_FAILED]: StatusText.PRECONDITION_FAILED,
    [StatusCode.PAYLOAD_TOO_LARGE]: StatusText.PAYLOAD_TOO_LARGE,
    [StatusCode.URI_TOO_LONG]: StatusText.URI_TOO_LONG,
    [StatusCode.UNSUPPORTED_MEDIA_TYPE]: StatusText.UNSUPPORTED_MEDIA_TYPE,
    [StatusCode.RANGE_NOT_SATISFIABLE]: StatusText.RANGE_NOT_SATISFIABLE,
    [StatusCode.EXPECTATION_FAILED]: StatusText.EXPECTATION_FAILED,
    [StatusCode.I_AM_A_TEAPOT]: StatusText.I_AM_A_TEAPOT,
    [StatusCode.MISDIRECTED_REQUEST]: StatusText.MISDIRECTED_REQUEST,
    [StatusCode.UNPROCESSABLE_ENTITY]: StatusText.UNPROCESSABLE_ENTITY,
    [StatusCode.LOCKED]: StatusText.LOCKED,
    [StatusCode.FAILED_DEPENDENCY]: StatusText.FAILED_DEPENDENCY,
    [StatusCode.TOO_EARLY]: StatusText.TOO_EARLY,
    [StatusCode.UPGRADE_REQUIRED]: StatusText.UPGRADE_REQUIRED,
    [StatusCode.PRECONDITION_REQUIRED]: StatusText.PRECONDITION_REQUIRED,
    [StatusCode.TOO_MANY_REQUESTS]: StatusText.TOO_MANY_REQUESTS,
    [StatusCode.REQUEST_HEADER_FIELDS_TOO_LARGE]: StatusText.REQUEST_HEADER_FIELDS_TOO_LARGE,
    [StatusCode.UNAVAILABLE_FOR_LEGAL_REASONS]: StatusText.UNAVAILABLE_FOR_LEGAL_REASONS,
    [StatusCode.INTERNAL_SERVER_ERROR]: StatusText.INTERNAL_SERVER_ERROR,
    [StatusCode.NOT_IMPLEMENTED]: StatusText.NOT_IMPLEMENTED,
    [StatusCode.BAD_GATEWAY]: StatusText.BAD_GATEWAY,
    [StatusCode.SERVICE_UNAVAILABLE]: StatusText.SERVICE_UNAVAILABLE,
    [StatusCode.GATEWAY_TIMEOUT]: StatusText.GATEWAY_TIMEOUT,
    [StatusCode.HTTP_VERSION_NOT_SUPPORTED]: StatusText.HTTP_VERSION_NOT_SUPPORTED,
    [StatusCode.VARIANT_ALSO_NEGOTIATES]: StatusText.VARIANT_ALSO_NEGOTIATES,
    [StatusCode.INSUFFICIENT_STORAGE]: StatusText.INSUFFICIENT_STORAGE,
    [StatusCode.LOOP_DETECTED]: StatusText.LOOP_DETECTED,
    [StatusCode.NOT_EXTENDED_OBSOLETED]: StatusText.NOT_EXTENDED_OBSOLETED,
    [StatusCode.NETWORK_AUTHENTICATION_REQUIRED]: StatusText.NETWORK_AUTHENTICATION_REQUIRED,
};

export function statusCodeIsRedirect(code: StatusCode): boolean {
    return code >= StatusCode.MULTIPLE_CHOICES && code < StatusCode.BAD_REQUEST;
}

export function statusCodeIsError(code: StatusCode): boolean {
    return statusCodeIsClientError(code) || statusCodeIsServerError(code);
}

export function statusCodeIsClientError(code: StatusCode): boolean {
    return code >= StatusCode.BAD_REQUEST && code < StatusCode.INTERNAL_SERVER_ERROR;
}

export function statusCodeIsServerError(code: StatusCode): boolean {
    return code >= StatusCode.INTERNAL_SERVER_ERROR;
}

export function statusCodeAsPhrase(code: StatusCode): StatusText {
    return statusCodeToText[code];
}
