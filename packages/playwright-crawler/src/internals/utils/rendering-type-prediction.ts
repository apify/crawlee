import type { RecoverableStatePersistenceOptions, Request } from '@crawlee/core';
import { describeComponent, RecoverableState } from '@crawlee/core';
import type { Awaitable } from '@crawlee/types';
import LogisticRegression from 'ml-logistic-regression';
import { Matrix } from 'ml-matrix';
import stringComparison from 'string-comparison';
import { z } from 'zod';

export type RenderingType = 'clientOnly' | 'static';

type URLComponents = string[];

const urlComponents = (url: URL): URLComponents => {
    return [url.hostname, ...url.pathname.split('/')];
};

const calculateUrlSimilarity = (a: URLComponents, b: URLComponents): number | undefined => {
    const values: number[] = [];

    if (a[0] !== b[0]) {
        return 0;
    }

    const maxLength = Math.max(a.length, b.length);

    // Only the hostname is present (no path components to compare) - the hosts already match.
    if (maxLength <= 1) {
        return 1;
    }

    for (let i = 1; i < maxLength; i++) {
        values.push(stringComparison.jaroWinkler.similarity(a[i] ?? '', b[i] ?? '') > 0.8 ? 1 : 0);
    }

    // The first component (index 0, the hostname) is excluded from the comparison above,
    // so it must also be excluded from the denominator of the weighted average.
    return sum(values) / (maxLength - 1);
};

const sum = (values: number[]) => values.reduce((acc, value) => acc + value);
const mean = (values: number[]) => (values.length > 0 ? sum(values) / values.length : undefined);

type FeatureVector = [staticResultsSimilarity: number, clientOnlyResultsSimilarity: number];

export interface RenderingTypePredictorOptions {
    /** A number between 0 and 1 that determines the desired ratio of rendering type detections */
    detectionRatio: number;
    /**
     * Unique identifier for this predictor instance. Used to generate a unique persistence key when
     * `persistenceOptions.persistStateKey` is not provided. If not provided, an auto-incrementing ID is used.
     * Explicit IDs share one namespace with the generated ones, so avoid explicit IDs like `'0'` or `'1'`.
     */
    id?: string | number;
    persistenceOptions?: Partial<RecoverableStatePersistenceOptions>;
}

/**
 * Minimal contract that any object passed to {@apilink AdaptivePlaywrightCrawler} as its
 * `renderingTypePredictor` option must satisfy.
 */
export interface IRenderingTypePredictor {
    /**
     * Predict the rendering type for a request, and how likely the crawler should be to verify it.
     *
     * Called once per request, before navigation - the crawler awaits it, so prefer loading whatever the
     * prediction needs up front over per-request I/O.
     */
    predict(request: Request): Awaitable<{
        renderingType: RenderingType;
        detectionProbabilityRecommendation: number;
    }>;

    /**
     * Report a rendering type established by a detection, or `clientOnly` when the `resultChecker` rejected an
     * HTTP-only result, so that future predictions can take it into account.
     *
     * The crawler does not await this per detection - it collects the returned promises and drains them in
     * `teardown()`, so an implementation that persists results asynchronously can keep batching its writes
     * and still be sure they land before the crawl ends.
     */
    storeResult(requests: Request | Request[], renderingType: RenderingType): Awaitable<void>;
}

const renderingType = z.enum(['clientOnly', 'static'] as const satisfies readonly RenderingType[]);

const predictorState = z.object({
    logreg: z.instanceof(LogisticRegression),
    detectionResults: z.map(renderingType, z.map(z.string().optional(), z.array(z.array(z.string())))),
});

const persistedState = z.object({
    logreg: z
        .record(z.string(), z.unknown())
        .prefault(() => new LogisticRegression({ numSteps: 1000, learningRate: 0.05 }).toJSON()),
    detectionResults: z
        .array(
            z.object({
                renderingType,
                urlPartsByLabel: z.array(
                    z.object({
                        label: z.string().optional(),
                        urlParts: z.array(z.array(z.string())),
                    }),
                ),
            }),
        )
        .prefault([]),
});

const stateCodec = z.codec(persistedState, predictorState, {
    decode: ({ logreg, detectionResults }) => ({
        logreg: LogisticRegression.load(logreg),
        detectionResults: new Map(
            detectionResults.map(({ renderingType, urlPartsByLabel }) => [
                renderingType,
                new Map(urlPartsByLabel.map(({ label, urlParts }) => [label, urlParts])),
            ]),
        ),
    }),
    encode: ({ logreg, detectionResults }) => ({
        logreg: logreg.toJSON(),
        detectionResults: Array.from(detectionResults.entries()).map(([renderingType, urlPartsByLabel]) => ({
            renderingType,
            urlPartsByLabel: Array.from(urlPartsByLabel.entries()).map(([label, urlParts]) => ({ label, urlParts })),
        })),
    }),
});

/**
 * Stores rendering type information for previously crawled URLs and predicts the rendering type for URLs that have yet to be crawled and recommends when rendering type detection should be performed.
 */
export class RenderingTypePredictor implements IRenderingTypePredictor {
    static #nextId = 0;

    /** The identifier used in the default persistence key. */
    readonly id: string;
    #detectionRatio: number;
    readonly #state: RecoverableState<z.infer<typeof predictorState>, z.input<typeof persistedState>>;

    constructor({ detectionRatio, id, persistenceOptions }: RenderingTypePredictorOptions) {
        this.id = id != null ? String(id) : String(RenderingTypePredictor.#nextId++);
        this.#detectionRatio = detectionRatio;
        this.#state = new RecoverableState({
            defaultState: () => stateCodec.decode({}),
            // The codec validates in the decode direction, so it is a Standard Schema as-is; encoding needs a call.
            deserialize: stateCodec,
            serialize: (state) => stateCodec.encode(state),
            persistStateKey: `CRAWLEE_RENDERING_TYPE_PREDICTOR_STATE_${this.id}`,
            persistenceEnabled: true,
            orderedKeyOwner:
                id == null && persistenceOptions?.persistStateKey === undefined
                    ? () => describeComponent(this)
                    : undefined,
            ...persistenceOptions,
        });
    }

    /**
     * Initialize the predictor by restoring persisted state.
     */
    async initialize(): Promise<void> {
        await this.#state.initialize();
    }

    /**
     * Stop persisting the model, writing it out one last time. `initialize()` reopens the persistence window.
     */
    async teardown(): Promise<void> {
        await this.#state.teardown();
    }

    async [Symbol.asyncDispose](): Promise<void> {
        await this.teardown();
    }

    /**
     * Predict the rendering type for a given URL and request label.
     */
    public predict({ url, loadedUrl, label }: Request): {
        renderingType: RenderingType;
        detectionProbabilityRecommendation: number;
    } {
        const { logreg } = this.#state.currentValue;
        if (logreg.classifiers.length === 0) {
            return { renderingType: 'clientOnly', detectionProbabilityRecommendation: 1 };
        }

        const predictionUrl = new URL(loadedUrl ?? url);

        const urlFeature = new Matrix([this.#calculateFeatureVector(urlComponents(predictionUrl), label)]);
        const [prediction] = logreg.predict(urlFeature);
        const scores = [logreg.classifiers[0].testScores(urlFeature), logreg.classifiers[1].testScores(urlFeature)];

        return {
            renderingType: prediction === 1 ? 'static' : 'clientOnly',
            detectionProbabilityRecommendation:
                Math.abs(scores[0] - scores[1]) < 0.1
                    ? 1
                    : this.#detectionRatio * Math.max(1, 5 - this.#resultCount(label)),
        };
    }

    /**
     * Store the rendering type for a given URL and request label. This updates the underlying prediction model, which may be costly.
     */
    public storeResult(requests: Request | Request[], renderingType: RenderingType) {
        const state = this.#state.currentValue;

        for (const { url, loadedUrl, label } of Array.isArray(requests) ? requests : [requests]) {
            const resultUrl = new URL(loadedUrl ?? url);

            if (!state.detectionResults.has(renderingType)) {
                state.detectionResults.set(renderingType, new Map());
            }

            if (!state.detectionResults.get(renderingType)!.has(label)) {
                state.detectionResults.get(renderingType)!.set(label, []);
            }

            state.detectionResults.get(renderingType)!.get(label)!.push(urlComponents(resultUrl));
        }

        this.#retrain();
    }

    #resultCount(label: string | undefined): number {
        return Array.from(this.#state.currentValue.detectionResults.values())
            .map((results) => results.get(label)?.length ?? 0)
            .reduce((acc, value) => acc + value, 0);
    }

    #calculateFeatureVector(url: URLComponents, label: string | undefined): FeatureVector {
        return [
            mean(
                (this.#state.currentValue.detectionResults.get('static')?.get(label) ?? []).map(
                    (otherUrl) => calculateUrlSimilarity(url, otherUrl) ?? 0,
                ),
            ) ?? 0,
            mean(
                (this.#state.currentValue.detectionResults.get('clientOnly')?.get(label) ?? []).map(
                    (otherUrl) => calculateUrlSimilarity(url, otherUrl) ?? 0,
                ),
            ) ?? 0,
        ];
    }

    #retrain(): void {
        const X: FeatureVector[] = [
            [0, 1],
            [1, 0],
        ];
        const Y: number[] = [0, 1];

        for (const [renderingType, urlsByLabel] of this.#state.currentValue.detectionResults.entries()) {
            for (const [label, urls] of urlsByLabel) {
                for (const url of urls) {
                    X.push(this.#calculateFeatureVector(url, label));
                    Y.push(renderingType === 'static' ? 1 : 0);
                }
            }
        }

        this.#state.currentValue.logreg.train(new Matrix(X), Matrix.columnVector(Y));
    }
}
