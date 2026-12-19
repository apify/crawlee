import { Readable } from 'node:stream';

import type { Request as CrawleeRequest } from '@crawlee/core';
import type { IHttpClient, ISession, SendRequestOptions, SendRequestOverrides } from '@crawlee/types';
import { processHttpRequestOptions } from '@crawlee/utils/internal';

import { storage as timeoutStorage } from '@apify/timeout';

/**
 * Prepares a function to be used as the `sendRequest` context helper.
 *
 * @internal
 * @param httpClient The HTTP client that will perform the requests.
 * @param originRequest The crawling request being processed.
 * @param session The user session associated with the current request.
 */
export function createSendRequest(httpClient: IHttpClient, originRequest: CrawleeRequest, session: ISession) {
    return async (
        overrideRequest: SendRequestOverrides = {},
        overrideOptions: SendRequestOptions = {},
    ): Promise<Response> => {
        const mergedHeaders = new Headers(originRequest.headers);
        new Headers(overrideRequest.headers).forEach((value, key) => {
            mergedHeaders.set(key, value);
        });

        const method = overrideRequest.method ?? originRequest.method;

        const opts = processHttpRequestOptions({
            ...overrideRequest,
            url: overrideRequest.url ?? originRequest.url,
            method,
            headers: mergedHeaders,
            body: overrideRequest.body === undefined ? undefined : Readable.from(overrideRequest.body),
        });

        // A GET or HEAD request cannot have a body, so the crawled request's payload is not reused for one.
        const fallbackBody = ['GET', 'HEAD'].includes(method.toUpperCase()) ? null : (originRequest.payload ?? null);

        const request = new Request(opts.url, {
            method: opts.method,
            headers: opts.headers,
            body: opts.body ? Readable.toWeb(opts.body) : fallbackBody,
            redirect: opts.followRedirect === false ? 'manual' : 'follow',
            // Node-specific option to make the request body work with streams
            duplex: 'half',
        } as RequestInit);

        const timeoutSignal = timeoutStorage.getStore()?.cancelTask.signal;
        const userSignal = overrideOptions.signal ?? opts.signal;
        const signal =
            timeoutSignal === undefined
                ? userSignal
                : userSignal === undefined || userSignal === timeoutSignal
                  ? timeoutSignal
                  : AbortSignal.any([timeoutSignal, userSignal]);

        return httpClient.sendRequest(request, {
            session,
            cookieJar: overrideOptions.cookieJar ?? opts.cookieJar ?? session.cookieJar,
            proxyUrl: overrideOptions.proxyUrl ?? opts.proxyUrl,
            timeoutMillis: overrideOptions.timeoutMillis ?? opts.timeout,
            signal,
            ignoreTlsErrors: overrideOptions.ignoreTlsErrors,
        });
    };
}
