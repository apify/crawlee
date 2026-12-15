import type {
    Action,
    ActOptions,
    ActResult,
    AgentConfig,
    ExtractOptions,
    LLMClient,
    ModelConfiguration,
    NonStreamingAgentInstance,
    ObserveOptions,
    Stagehand,
    StreamingAgentInstance,
} from '@browserbasehq/stagehand';
import type {
    BrowserCrawlerOptions,
    BrowserCrawlingContext,
    BrowserHook,
    ContextPipeline,
    CrawlingContext,
    GetUserDataFromRequest,
    OwnedBrowserPool,
    RequestHandler,
    RouterHandler,
    RouterRoutes,
    RouteSchemas,
    RoutesFromSchemas,
} from '@crawlee/browser';
import { BrowserCrawler, Router } from '@crawlee/browser';
import type { Dictionary } from '@crawlee/types';
import { assertBrowserPoolNotConfigured, parseArgument, schemas } from '@crawlee/utils/internal';
import type { Page, Response } from 'playwright';
import { z } from 'zod';

import { stagehandBrowserPool, type StagehandRemoteBrowserOptions } from './stagehand-browser-pool.js';
import type { StagehandController } from './stagehand-controller.js';
import type { StagehandLaunchContext } from './stagehand-launcher.js';
import { enhancePageWithStagehand } from './utils/stagehand-utils.js';

/**
 * Stagehand-specific configuration options.
 */
export interface StagehandOptions {
    /**
     * Environment to run Stagehand in.
     * - `'LOCAL'`: Use local browser (default)
     * - `'BROWSERBASE'`: Use Browserbase cloud browsers
     * @default 'LOCAL'
     */
    env?: 'LOCAL' | 'BROWSERBASE';

    /**
     * API key - interpreted based on the `env` setting:
     * - When `env: 'LOCAL'`: LLM provider API key (OpenAI, Anthropic, or Google)
     * - When `env: 'BROWSERBASE'`: Browserbase API key
     *
     * For LOCAL env, can also be set via environment variables:
     * - OpenAI: `OPENAI_API_KEY`
     * - Anthropic: `ANTHROPIC_API_KEY`
     * - Google: `GOOGLE_API_KEY`
     *
     * @example
     * ```typescript
     * // Local with OpenAI
     * stagehandOptions: {
     *   env: 'LOCAL',
     *   model: 'openai/gpt-4.1-mini',
     *   apiKey: 'your-api-key',
     * }
     *
     * // Browserbase cloud
     * stagehandOptions: {
     *   env: 'BROWSERBASE',
     *   apiKey: 'your-browserbase-api-key',
     *   projectId: 'proj-...',
     * }
     * ```
     */
    apiKey?: string;

    /**
     * Browserbase project ID (required when env is 'BROWSERBASE').
     */
    projectId?: string;

    /**
     * AI model to use for act(), extract(), observe() operations.
     * Can be a string like "openai/gpt-4.1-mini" or a detailed ModelConfiguration object.
     * @default 'openai/gpt-4.1-mini'
     * @example "openai/gpt-4.1-mini"
     * @example "anthropic/claude-sonnet-4-20250514"
     */
    model?: ModelConfiguration;

    /**
     * Logging verbosity level.
     * - 0: Minimal logging
     * - 1: Standard logging
     * - 2: Debug logging
     * @default 0
     */
    verbose?: 0 | 1 | 2;

    /**
     * Enable automatic error recovery for failed AI operations.
     * @default true
     */
    selfHeal?: boolean;

    /**
     * Time to wait for DOM to stabilize before performing AI operations (ms).
     * @default 30000
     */
    domSettleTimeout?: number;

    /**
     * Custom LLM client for AI operations.
     */
    llmClient?: LLMClient;

    /**
     * Custom system prompt for AI operations.
     */
    systemPrompt?: string;

    /**
     * Enable logging of AI inference details to file for debugging.
     * @default false
     */
    logInferenceToFile?: boolean;

    /**
     * Cache directory for observation caching to improve performance.
     */
    cacheDir?: string;
}

/**
 * Enhanced Playwright Page with Stagehand AI methods.
 */
export interface StagehandPage extends Page {
    /**
     * Perform an action on the page using natural language.
     *
     * @param instruction - Natural language instruction for the action
     * @param options - Optional configuration for the action
     * @returns Promise that resolves with the action result
     *
     * @example
     * ```typescript
     * await page.act('Click the login button');
     * await page.act('Fill in email with test@example.com');
     * await page.act('Scroll down to load more items');
     * ```
     */
    act(instruction: string, options?: Omit<ActOptions, 'page'>): Promise<ActResult>;

    /**
     * Extract structured data from the page using natural language and a Zod schema.
     *
     * @param instruction - Natural language description of what to extract
     * @param schema - Zod schema defining the structure of the data
     * @param options - Optional configuration for the extraction
     * @returns Promise that resolves with the extracted data matching the schema
     *
     * @example
     * ```typescript
     * const data = await page.extract(
     *   'Get product title and price',
     *   z.object({
     *     title: z.string(),
     *     price: z.number(),
     *   })
     * );
     * ```
     */
    extract<T>(instruction: string, schema: z.ZodType<T>, options?: Omit<ExtractOptions, 'page'>): Promise<T>;

    /**
     * Observe the page and get AI-suggested actions.
     *
     * @param options - Optional configuration for the observation
     * @returns Promise that resolves with available actions on the page
     *
     * @example
     * ```typescript
     * const suggestions = await page.observe();
     * console.log('Available actions:', suggestions);
     * ```
     */
    observe(options?: Omit<ObserveOptions, 'page'>): Promise<Action[]>;

    /**
     * Create an autonomous agent for multi-step workflows.
     *
     * @param config - Configuration for the agent
     * @returns Agent instance that can execute complex workflows
     *
     * @example
     * ```typescript
     * const agent = page.agent({ task: 'Find and add cheapest laptop to cart' });
     * await agent.execute();
     * ```
     */
    agent(config: AgentConfig & { stream: true }): StreamingAgentInstance;
    agent(config?: AgentConfig & { stream?: false }): NonStreamingAgentInstance;
}

/**
 * Crawling context for StagehandCrawler with enhanced page object.
 */
/**
 * Goto options for StagehandCrawler navigation.
 */
export type StagehandGotoOptions = NonNullable<Parameters<Page['goto']>[1]>;

export interface StagehandCrawlingContext<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> extends BrowserCrawlingContext<StagehandPage, Response, UserData, StagehandGotoOptions> {
    /**
     * Enhanced Playwright page with Stagehand AI methods.
     * Use page.act(), page.extract(), page.observe(), page.agent() for AI-powered operations.
     */
    page: StagehandPage;

    /**
     * Stagehand instance for advanced control.
     * Usually you don't need to access this directly - use the enhanced page methods instead.
     */
    stagehand: Stagehand;
}

/**
 * Hook function for StagehandCrawler.
 */
export type StagehandHook<
    UserData extends Dictionary = any, // with default to Dictionary we cant use a typed router in untyped crawler
> = BrowserHook<StagehandCrawlingContext<UserData>>;

/**
 * Options for StagehandCrawler.
 */
export interface StagehandCrawlerOptions<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends StagehandCrawlingContext = StagehandCrawlingContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<StagehandCrawlingContext['request']>
    >,
    StatisticStateExtension extends object = {},
> extends Omit<
    BrowserCrawlerOptions<
        StagehandPage,
        Response,
        StagehandCrawlingContext,
        ContextExtension,
        ExtendedContext,
        Routes,
        StatisticStateExtension
    >,
    'ignoreShadowRoots' | 'ignoreIframes'
> {
    /**
     * Stagehand-specific configuration options.
     * These options configure the AI behavior and Browserbase integration.
     */
    stagehandOptions?: StagehandOptions;

    /**
     * Launch context with Stagehand-specific options.
     */
    launchContext?: StagehandLaunchContext;

    /**
     * Whether to run browser in headless mode. Defaults to `true`.
     * Can be also set via {@apilink Configuration}.
     */
    headless?: boolean;

    /**
     * Connect to an existing remote browser over CDP via Stagehand's `cdpUrl` instead of launching locally.
     * Only a static string `endpoint` is supported, and it cannot be combined with a proxy.
     */
    remoteBrowser?: StagehandRemoteBrowserOptions;

    /**
     * Function that is called to process each request.
     *
     * The function receives the {@apilink StagehandCrawlingContext} as an argument, where:
     * - `request` is an instance of the {@apilink Request} object with details about the URL to open, HTTP method etc.
     * - `page` is an enhanced Playwright [`Page`](https://playwright.dev/docs/api/class-page) with AI methods
     * - `response` is the main resource response as returned by `page.goto(request.url)`
     * - `stagehand` is the Stagehand instance for advanced control
     *
     * The page object is enhanced with AI-powered methods:
     * - `page.act(instruction)` - Perform actions using natural language
     * - `page.extract(instruction, schema)` - Extract structured data
     * - `page.observe()` - Get AI-suggested actions
     * - `page.agent(config)` - Create autonomous agents
     *
     * The function must return a promise, which is then awaited by the crawler.
     *
     * If the function throws an exception, the crawler will try to re-crawl the
     * request later, up to `option.maxRequestRetries` times.
     *
     * @example
     * ```typescript
     * async requestHandler({ request, page, log }) {
     *   log.info(`Processing ${request.url}`);
     *
     *   // Use AI-powered actions
     *   await page.act('Click the Products menu');
     *
     *   // Extract structured data
     *   const products = await page.extract(
     *     'Get all products',
     *     z.object({
     *       items: z.array(z.object({
     *         name: z.string(),
     *         price: z.number(),
     *       })),
     *     })
     *   );
     *
     *   // Mix with standard Playwright methods
     *   await page.screenshot({ path: 'products.png' });
     * }
     * ```
     */
    // Both union members must share the exact same call signature, otherwise TS cannot contextually type
    // an inline `requestHandler({ page, request, ... })`. `StagehandCrawlingContext` already carries a
    // `LoadedRequest`, so using `ExtendedContext` for both keeps the signatures identical.
    requestHandler?: RouterHandler<ExtendedContext, Routes> | RequestHandler<ExtendedContext>;

    /**
     * Async functions that are sequentially evaluated before the navigation.
     */
    preNavigationHooks?: BrowserHook<
        StagehandCrawlingContext<GetUserDataFromRequest<ExtendedContext['request']>>,
        ContextExtension
    >[];

    /**
     * Async functions that are sequentially evaluated after the navigation.
     */
    postNavigationHooks?: BrowserHook<
        StagehandCrawlingContext<GetUserDataFromRequest<ExtendedContext['request']>>,
        ContextExtension
    >[];
}

/**
 * StagehandCrawler provides AI-powered web crawling using Browserbase's Stagehand library.
 *
 * It extends {@apilink BrowserCrawler} and adds natural language interaction capabilities:
 * - `page.act()` - Perform actions using natural language
 * - `page.extract()` - Extract structured data with AI
 * - `page.observe()` - Get AI-suggested actions
 * - `page.agent()` - Create autonomous agents for complex workflows
 *
 * The crawler automatically applies anti-blocking features including browser fingerprinting,
 * making it suitable for crawling sites with bot protection like Cloudflare.
 *
 * @example
 * ```typescript
 * import { StagehandCrawler } from '@crawlee/stagehand';
 * import { z } from 'zod';
 *
 * const crawler = new StagehandCrawler({
 *   stagehandOptions: {
 *     env: 'LOCAL',
 *     model: 'openai/gpt-4.1-mini',
 *     verbose: 1,
 *   },
 *   maxConcurrency: 3,
 *   async requestHandler({ page, request, log }) {
 *     log.info(`Crawling ${request.url}`);
 *
 *     // Use AI to interact with the page
 *     await page.act('Click the Products link');
 *     await page.act('Scroll to load more items');
 *
 *     // Extract structured data
 *     const products = await page.extract(
 *       'Get all product names and prices',
 *       z.object({
 *         items: z.array(z.object({
 *           name: z.string(),
 *           price: z.number(),
 *         })),
 *       })
 *     );
 *
 *     log.info(`Found ${products.items.length} products`);
 *   },
 * });
 *
 * await crawler.run(['https://example.com']);
 * ```
 */
export class StagehandCrawler<
    ContextExtension = Dictionary<never>,
    ExtendedContext extends StagehandCrawlingContext = StagehandCrawlingContext & ContextExtension,
    Routes extends Record<keyof Routes, Dictionary> = Record<
        string,
        GetUserDataFromRequest<StagehandCrawlingContext['request']>
    >,
    StatisticStateExtension extends object = {},
> extends BrowserCrawler<
    StagehandPage,
    Response,
    StagehandCrawlingContext,
    ContextExtension,
    ExtendedContext,
    Routes,
    StatisticStateExtension
> {
    /**
     * @internal
     */
    protected static override optionsShape = {
        ...BrowserCrawler.optionsShape,
        launchContext: schemas.anyObject.default(() => ({})),
        stagehandOptions: schemas.anyObject.optional(),
        headless: z.boolean().optional(),
    };

    /** @internal */
    protected static override optionsSchema = z.strictObject(StagehandCrawler.optionsShape);

    /** Only `parseWithCheerio` reads the omitted options, and the Stagehand context has no such helper. */
    static #constructorOptionsSchema = StagehandCrawler.optionsSchema.omit({
        ignoreShadowRoots: true,
        ignoreIframes: true,
    });

    /**
     * Creates a new instance of StagehandCrawler.
     *
     * @param options - Crawler configuration options
     */
    constructor(
        options: StagehandCrawlerOptions<ContextExtension, ExtendedContext, Routes, StatisticStateExtension> = {},
    ) {
        const parsedOptions = parseArgument(
            options,
            StagehandCrawler.#constructorOptionsSchema,
            'StagehandCrawlerOptions',
        );

        const { stagehandOptions, launchContext, headless, configuration, ...browserCrawlerOptions } = parsedOptions;

        if (options.browserPool) {
            // The raw options, not the parsed ones: `launchContext` has a default, so by now it is always set.
            assertBrowserPoolNotConfigured(new.target.name, {
                launchContext: options.launchContext,
                stagehandOptions: options.stagehandOptions,
                headless: options.headless,
            });
        }

        super({
            ...(browserCrawlerOptions as StagehandCrawlerOptions<
                ContextExtension,
                ExtendedContext,
                Routes,
                StatisticStateExtension
            >),
            configuration,
            // The pool serves plain Playwright pages - a page only becomes a `StagehandPage` further down the
            // pipeline, once `setUpStagehand` enhances it - so its page type is narrower than the crawler's.
            browserPoolBuilder: (remoteBrowser) => {
                if (remoteBrowser && browserCrawlerOptions.proxyConfiguration) {
                    throw new Error(
                        'StagehandCrawler: `remoteBrowser` cannot be combined with `proxyConfiguration` because Stagehand ignores launch options when attaching to an existing browser.',
                    );
                }

                return stagehandBrowserPool({
                    launchContext,
                    stagehandOptions,
                    headless,
                    configuration,
                    remoteBrowser: remoteBrowser as StagehandRemoteBrowserOptions | undefined,
                }) as unknown as OwnedBrowserPool<StagehandPage>;
            },
            contextPipelineBuilder: () => this.#buildContextPipeline(),
        });
    }

    #buildContextPipeline(): ContextPipeline<CrawlingContext, StagehandCrawlingContext> {
        return this.buildContextPipeline().compose(this.#setUpStagehand.bind(this));
    }

    /**
     * Resolves the {@apilink StagehandController} that owns the given page, or
     * `undefined` when the pool does not expose controllers (e.g. a custom
     * {@apilink IBrowserPool} implementation).
     *
     * Stagehand needs direct controller access to reach the `Stagehand`
     * instance bound to the page's browser, which is why it reaches past the
     * {@apilink IBrowserPool} abstraction here.
     */
    #getBrowserControllerByPage(page: StagehandPage): StagehandController | undefined {
        if ('getBrowserControllerByPage' in this.browserPool) {
            return (
                this.browserPool as unknown as {
                    getBrowserControllerByPage(page: StagehandPage): StagehandController | undefined;
                }
            ).getBrowserControllerByPage(page);
        }

        return undefined;
    }

    /**
     * Enhance the page with Stagehand AI methods.
     */
    async #setUpStagehand(crawlingContext: { page: Page }): Promise<{ stagehand: Stagehand; page: StagehandPage }> {
        const controller = this.#getBrowserControllerByPage(crawlingContext.page as StagehandPage);

        if (!controller) {
            throw new Error(
                'Could not resolve StagehandController for page — is the browser pool configured correctly?',
            );
        }

        const stagehand = controller.getStagehand();

        return {
            stagehand,
            page: enhancePageWithStagehand(crawlingContext.page, stagehand),
        };
    }

    /**
     * Navigation handler for Stagehand crawler.
     * Uses standard Playwright navigation.
     */
    protected override async navigationHandler(
        crawlingContext: StagehandCrawlingContext,
        gotoOptions: StagehandGotoOptions,
    ): Promise<Response | null> {
        // Use standard page.goto for navigation
        return crawlingContext.page.goto(crawlingContext.request.url, gotoOptions);
    }
}

/**
 * Creates a new router for StagehandCrawler with type-safe route handlers.
 *
 * @param options - Router options
 * @returns Configured router instance
 *
 * @example
 * ```typescript
 * const router = createStagehandRouter();
 *
 * router.addHandler('product', async ({ page, request, log }) => {
 *   log.info(`Processing product: ${request.url}`);
 *   const data = await page.extract('Get product info', schema);
 * });
 *
 * router.addDefaultHandler(async ({ page, enqueueLinks }) => {
 *   await enqueueLinks({ include: ['https://example.com/products/*'] });
 * });
 *
 * const crawler = new StagehandCrawler({
 *   requestHandler: router,
 * });
 * ```
 */
export function createStagehandRouter<
    Context extends StagehandCrawlingContext = StagehandCrawlingContext,
    Routes extends Record<keyof Routes, Dictionary> = Record<string, GetUserDataFromRequest<Context['request']>>,
>(routes?: RouterRoutes<Context, Routes>): RouterHandler<Context, Routes>;
export function createStagehandRouter<
    Context extends StagehandCrawlingContext = StagehandCrawlingContext,
    UserData extends Dictionary = GetUserDataFromRequest<Context['request']>,
>(routes?: RouterRoutes<Context, Record<string, UserData>>): RouterHandler<Context, Record<string, UserData>>;
export function createStagehandRouter<
    Context extends StagehandCrawlingContext = StagehandCrawlingContext,
    const Schemas extends RouteSchemas = RouteSchemas,
>(schemas: Schemas): RouterHandler<Context, RoutesFromSchemas<Schemas>>;
export function createStagehandRouter(routesOrSchemas?: any): any {
    return Router.create(routesOrSchemas);
}
