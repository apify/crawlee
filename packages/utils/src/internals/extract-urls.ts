import { FetchHttpClient } from '@crawlee/http-client';
import type { IHttpClient } from '@crawlee/types';
import { z } from 'zod';

import { URL_NO_COMMAS_REGEX } from './general.js';
import { httpClient as httpClientSchema } from './schemas.js';
import { parseArgument } from './validation.js';

const downloadListOfUrlsOptionsSchema = z.strictObject({
    url: z.url({ protocol: /^https?$/ }),
    encoding: z.string().default('utf8'),
    urlRegExp: z.instanceof(RegExp).default(URL_NO_COMMAS_REGEX),
    proxyUrl: z.string().optional(),
    httpClient: httpClientSchema.default(() => new FetchHttpClient()),
});

const extractUrlsOptionsSchema = z.strictObject({
    string: z.string(),
    urlRegExp: z.instanceof(RegExp).default(URL_NO_COMMAS_REGEX),
});

export interface DownloadListOfUrlsOptions {
    /**
     * URL to the file
     */
    url: string;

    /**
     * The encoding of the file.
     * @default 'utf8'
     */
    encoding?: BufferEncoding;

    /**
     * Custom regular expression to identify the URLs in the file to extract.
     * The regular expression should be case-insensitive and have global flag set (i.e. `/something/gi`).
     * @default URL_NO_COMMAS_REGEX
     */
    urlRegExp?: RegExp;

    /** Allows to use a proxy for the download request. */
    proxyUrl?: string;

    /**
     * Custom HTTP client to use for downloading the file.
     */
    httpClient?: IHttpClient;
}

/**
 * Returns a promise that resolves to an array of urls parsed from the resource available at the provided url.
 * Optionally, custom regular expression and encoding may be provided.
 */
export async function downloadListOfUrls(options: DownloadListOfUrlsOptions): Promise<string[]> {
    const { url, encoding, urlRegExp, proxyUrl, httpClient } = parseArgument(options, downloadListOfUrlsOptionsSchema);

    const response = await httpClient.sendRequest(new Request(url, { method: 'GET' }), {
        proxyUrl,
    });

    // `encoding` is a Node.js `BufferEncoding`, and `TextDecoder` rejects several of those (`utf16le`, `ucs2`, `binary`,
    // `base64`, ...). Unlike `TextDecoder`, `Buffer` keeps a byte order mark, so drop it here.
    const string = Buffer.from(await response.arrayBuffer())
        .toString(encoding)
        .replace(/^\uFEFF/, '');

    return extractUrls({ string, urlRegExp });
}

export interface ExtractUrlsOptions {
    /**
     * The string to extract URLs from.
     */
    string: string;

    /**
     * Custom regular expression
     * @default URL_NO_COMMAS_REGEX
     */
    urlRegExp?: RegExp;
}

/**
 * Collects all URLs in an arbitrary string to an array, optionally using a custom regular expression.
 */
export function extractUrls(options: ExtractUrlsOptions): string[] {
    const { string, urlRegExp } = parseArgument(options, extractUrlsOptionsSchema);
    const lines = string.split('\n');
    const result: string[] = [];

    for (const line of lines) {
        result.push(...(line.match(urlRegExp) ?? []).map(trimUnbalancedClosingParens));
    }

    return result;
}

/**
 * URLs may contain parentheses (`/wiki/Foo_(bar)`), so the URL regexes accept `)`. A URL written in
 * parentheses in text, `(see https://example.com/page)`, then ends with the closing one. Drop closing
 * parentheses at the end that have no opening one in the URL.
 */
function trimUnbalancedClosingParens(url: string): string {
    let end = url.length;
    let open = 0;
    let close = 0;
    for (const char of url) {
        if (char === '(') open++;
        else if (char === ')') close++;
    }
    while (close > open && url[end - 1] === ')') {
        end--;
        close--;
    }
    return url.slice(0, end);
}

/**
 * Helper function used to validate URLs used when extracting URLs from a page
 */
export function tryAbsoluteURL(href: string, baseUrl: string): string | undefined {
    try {
        return new URL(href, baseUrl).href;
    } catch {
        return undefined;
    }
}
