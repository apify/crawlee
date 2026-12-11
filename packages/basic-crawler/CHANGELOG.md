# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* `sendRequest` uses correct `Session` instance and allows for overrides ([#3313](https://github.com/apify/crawlee/issues/3313)) ([db31875](https://github.com/apify/crawlee/commit/db31875811e08ecc73954c5065da5e72ceed645a)), closes [#3117](https://github.com/apify/crawlee/issues/3117)
* **basic:** adapt per-domain concurrency after HTTP 429 responses ([#4474](https://github.com/apify/crawlee/issues/4474)) ([10ba99b](https://github.com/apify/crawlee/commit/10ba99b39709c806fadb82f19724fa9c9bf5c542)), closes [#4355](https://github.com/apify/crawlee/issues/4355)
* **basic:** compile include/exclude patterns once per `addRequests` call ([#4350](https://github.com/apify/crawlee/issues/4350)) ([6df2aa6](https://github.com/apify/crawlee/commit/6df2aa61e2b0e45f8d1b71e804e2a9bf5b35ff21)), closes [#4349](https://github.com/apify/crawlee/issues/4349)
* **basic:** empty a lazily-opened inner queue in ThrottlingRequestManager.purge() ([#4394](https://github.com/apify/crawlee/issues/4394)) ([377c7a4](https://github.com/apify/crawlee/commit/377c7a4943f1856119e66ff448ffc669f1cd0be2)), closes [#4391](https://github.com/apify/crawlee/issues/4391)
* **basic:** forward `proxyUrl` from `sendRequest` to the HTTP client ([#4267](https://github.com/apify/crawlee/issues/4267)) ([60c131e](https://github.com/apify/crawlee/commit/60c131e61e6789eaa7b6264f57c616791be14523))
* **basic:** ignore completed domains when waiting for cooldowns ([#4294](https://github.com/apify/crawlee/issues/4294)) ([09d3ffe](https://github.com/apify/crawlee/commit/09d3ffe5b26848463d03f131dbae7c6fbf2d9d43))
* **basic:** isolate crawler.run() from the caller's storage transaction ([#4093](https://github.com/apify/crawlee/issues/4093)) ([c3bd464](https://github.com/apify/crawlee/commit/c3bd464ee500c5824748728ecf6b20df64116b24)), closes [#4071](https://github.com/apify/crawlee/issues/4071)
* **basic:** match every URL against a global or sticky RegExp in include and exclude ([#4514](https://github.com/apify/crawlee/issues/4514)) ([1f6c602](https://github.com/apify/crawlee/commit/1f6c602dc98d322db3540166698020b327892f38)), closes [#4513](https://github.com/apify/crawlee/issues/4513)
* **basic:** preserve request error messages without stacks ([#4092](https://github.com/apify/crawlee/issues/4092)) ([8086839](https://github.com/apify/crawlee/commit/80868395ebe390d47867a099a1c31608599958d0)), closes [#4087](https://github.com/apify/crawlee/issues/4087)
* **basic:** reject duplicate crawler IDs ([#4522](https://github.com/apify/crawlee/issues/4522)) ([af48580](https://github.com/apify/crawlee/commit/af48580c87e4e7a82c40776704f782857b70d758)), closes [#4516](https://github.com/apify/crawlee/issues/4516)
* **basic:** report skips from background add batches ([#4078](https://github.com/apify/crawlee/issues/4078)) ([2436868](https://github.com/apify/crawlee/commit/2436868127ecd184051ada132a622c224d02eddc)), closes [#4072](https://github.com/apify/crawlee/issues/4072) [#4072](https://github.com/apify/crawlee/issues/4072)
* **basic:** settle teardown during crawler startup ([#4094](https://github.com/apify/crawlee/issues/4094)) ([51a74ca](https://github.com/apify/crawlee/commit/51a74cabc16ff1b80e4e17e8cb033f0465b227d8))
* **basic:** stop SitemapRequestLoader from looping on cyclic sitemap indexes ([#4172](https://github.com/apify/crawlee/issues/4172)) ([ec5efcc](https://github.com/apify/crawlee/commit/ec5efcc5006e92dc0e3579116792509c5831ba34))
* check robots.txt only for links that pass the enqueue filters ([#4388](https://github.com/apify/crawlee/issues/4388)) ([80236d9](https://github.com/apify/crawlee/commit/80236d98298054398830fb5e71dd253e807ad8a3)), closes [#4385](https://github.com/apify/crawlee/issues/4385)
* **core:** keep a single `EventManager` per process ([#4482](https://github.com/apify/crawlee/issues/4482)) ([0f0b7b0](https://github.com/apify/crawlee/commit/0f0b7b05810c98e2c4745a85dd88fef9e0bb1cc8)), closes [#4224](https://github.com/apify/crawlee/issues/4224)
* **core:** log background request-batch failures instead of swallowing them ([#4103](https://github.com/apify/crawlee/issues/4103)) ([c703230](https://github.com/apify/crawlee/commit/c7032308b2736367dd566938738844361e363664))
* **core:** make skipNavigation request bookkeeping proxy-safe ([#4099](https://github.com/apify/crawlee/issues/4099)) ([73ee995](https://github.com/apify/crawlee/commit/73ee99530e794b8ac4ba363f5956bba72874add3))
* **core:** stop draining async iterables after maxNewRequests is exhausted ([#3579](https://github.com/apify/crawlee/issues/3579)) ([5e834e9](https://github.com/apify/crawlee/commit/5e834e96255a76bee131c902bc21b60dba651513))
* detect the AWS WAF challenge and CAPTCHA with `retryOnBlocked` ([#4184](https://github.com/apify/crawlee/issues/4184)) ([eda7b94](https://github.com/apify/crawlee/commit/eda7b9480c69aa464f66a650fc73d377baad351c)), closes [#4183](https://github.com/apify/crawlee/issues/4183) [#2277](https://github.com/apify/crawlee/issues/2277) [#4170](https://github.com/apify/crawlee/issues/4170) [#2256](https://github.com/apify/crawlee/issues/2256)
* Do not store proxy passwords in persisted SessionPool state ([#4532](https://github.com/apify/crawlee/issues/4532)) ([f3cc422](https://github.com/apify/crawlee/commit/f3cc422ac30655cc6b6c3998fab171590aef488e))
* Don't empty the request queue between run() calls ([#4056](https://github.com/apify/crawlee/issues/4056)) ([5656fed](https://github.com/apify/crawlee/commit/5656fed0f54cb4ac3ec91f82270fed25f96e1773))
* don't give up on a stalled domain while another one is cooling down ([#4325](https://github.com/apify/crawlee/issues/4325)) ([d10a420](https://github.com/apify/crawlee/commit/d10a4200aa1ee69a4dbf51b1f384bf368ab5745f))
* don't hang on requests that cannot be loaded from the queue ([#4305](https://github.com/apify/crawlee/issues/4305)) ([f890fa6](https://github.com/apify/crawlee/commit/f890fa635d0edafe4a9d61fa460031ddc5cd0e7b)), closes [#4304](https://github.com/apify/crawlee/issues/4304)
* fetch robots.txt through the crawler's HTTP client like a browser ([#4218](https://github.com/apify/crawlee/issues/4218)) ([e4c8964](https://github.com/apify/crawlee/commit/e4c89640d25d5c123d7ffab6e7f35085fc5ff559))
* Fix `skipNavigation` behavior in `HttpCrawler` subclasses ([#3381](https://github.com/apify/crawlee/issues/3381)) ([d9b5fe0](https://github.com/apify/crawlee/commit/d9b5fe08038a26abffd341cf9fe4490174d1059c)), closes [#3304](https://github.com/apify/crawlee/issues/3304)
* Fix AutoscaledPool.pause time units ([#4461](https://github.com/apify/crawlee/issues/4461)) ([b01618d](https://github.com/apify/crawlee/commit/b01618dfa6e23db411e5d860acdb5a0c930b5b99)), closes [#4448](https://github.com/apify/crawlee/issues/4448)
* Fix ErrorHandler type ([#3881](https://github.com/apify/crawlee/issues/3881)) ([5098248](https://github.com/apify/crawlee/commit/50982482e9c39152432a08b7f6152aa0cac7f7fd)), closes [#3424](https://github.com/apify/crawlee/issues/3424)
* give each crawler without an `id` its own `useState()` state ([#4508](https://github.com/apify/crawlee/issues/4508)) ([09f3e92](https://github.com/apify/crawlee/commit/09f3e9251db3e4d5ce05472957eea0ea6dc93d47)), closes [#3024](https://github.com/apify/crawlee/issues/3024)
* honor `followRedirect` in `sendRequest` and drop the unused `encoding` option ([#4469](https://github.com/apify/crawlee/issues/4469)) ([ae4e1c0](https://github.com/apify/crawlee/commit/ae4e1c09ee457cd52070e8c2a301c3f315b564cc)), closes [#4449](https://github.com/apify/crawlee/issues/4449)
* Invoke deferred cleanup after error handling ([#3876](https://github.com/apify/crawlee/issues/3876)) ([de94603](https://github.com/apify/crawlee/commit/de946038debb7b7b5917936e5eaa71544479c7e2)), closes [#3873](https://github.com/apify/crawlee/issues/3873)
* log warning on sharing `useState()`, add `id` option to `BasicCrawler` ([#3309](https://github.com/apify/crawlee/issues/3309)) ([58eb9fa](https://github.com/apify/crawlee/commit/58eb9fa29bbffd30d7247022c1b8ce15023e2633)), closes [#3024](https://github.com/apify/crawlee/issues/3024)
* pass restored `ProxyInfo` to `newProxyInfo` ([#4198](https://github.com/apify/crawlee/issues/4198)) ([d401355](https://github.com/apify/crawlee/commit/d401355e3810511e227af2100686f1fc83f91db2)), closes [apify/apify-sdk-js#760](https://github.com/apify/apify-sdk-js/issues/760)
* **playwright:** include downloads started by navigation in `listDownloads()` ([#4456](https://github.com/apify/crawlee/issues/4456)) ([c3b2ef4](https://github.com/apify/crawlee/commit/c3b2ef42fa35a40b385e42ee9d7b34c320a7b5c8))
* Rectify inconsistencies in the StorageClient interface family ([#3800](https://github.com/apify/crawlee/issues/3800)) ([a57768b](https://github.com/apify/crawlee/commit/a57768bfad089c6310e368f32275bd076bb5b23c))
* rectify transformRequestFunction precedence rules ([#3372](https://github.com/apify/crawlee/issues/3372)) ([b663940](https://github.com/apify/crawlee/commit/b6639404d96b906010094d2cb5ebdd1e2ca08e0e))
* Remove mostly unused Request.userData.forefront field ([#4157](https://github.com/apify/crawlee/issues/4157)) ([761be27](https://github.com/apify/crawlee/commit/761be275c6ceb9c26f292d7939c9e9eccb88da91)), closes [#4139](https://github.com/apify/crawlee/issues/4139)
* remove noisy implicit configuration warning from service locator ([#3837](https://github.com/apify/crawlee/issues/3837)) ([ffd1dab](https://github.com/apify/crawlee/commit/ffd1dabaad99fe7899bb5fca6f326932a37ab0be)), closes [#3582](https://github.com/apify/crawlee/issues/3582)
* replace a retired session in `SessionPool.addSession()` ([#4165](https://github.com/apify/crawlee/issues/4165)) ([a97a311](https://github.com/apify/crawlee/commit/a97a31133e7ff6eed1ad1279ac9d1d92d2e5b738)), closes [#4143](https://github.com/apify/crawlee/issues/4143)
* Reset consecutive http 429 count on crawl progress ([#4354](https://github.com/apify/crawlee/issues/4354)) ([ddd9491](https://github.com/apify/crawlee/commit/ddd9491bc1eb0a1155daa22730b83d8d7535a68e))
* Run extendContext before navigation hooks ([#3908](https://github.com/apify/crawlee/issues/3908)) ([aeee91d](https://github.com/apify/crawlee/commit/aeee91d608558bc2a5ebc6fe7eb518967222f0ac)), closes [#3420](https://github.com/apify/crawlee/issues/3420)
* Throw when proxyConfiguration and sessionPool are configured at once ([#4488](https://github.com/apify/crawlee/issues/4488)) ([8dcb2ac](https://github.com/apify/crawlee/commit/8dcb2ac7e6988b403c6c67e1bcc0ed6479e0a379))
* use one enqueue strategy implementation for enqueueLinks, sitemaps and robots.txt ([#4345](https://github.com/apify/crawlee/issues/4345)) ([b98c573](https://github.com/apify/crawlee/commit/b98c573555318c3e233a9b5bec961b89385e4be7))
* When using FetchHttpClient, crash on requests with proxyUrl ([#4510](https://github.com/apify/crawlee/issues/4510)) ([ecee2b4](https://github.com/apify/crawlee/commit/ecee2b4e320b5a8d90ba6e16936b1d7ea758a56b)), closes [#4504](https://github.com/apify/crawlee/issues/4504)

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* Accept custom extensions in the IStatistics interface ([#3982](https://github.com/apify/crawlee/issues/3982)) ([e00e8ce](https://github.com/apify/crawlee/commit/e00e8ce84fba55422e7314c95d561c4dd920f2ca)), closes [#3525](https://github.com/apify/crawlee/issues/3525)
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* add `initialConcurrency` crawler option ([#4067](https://github.com/apify/crawlee/issues/4067)) ([45565e2](https://github.com/apify/crawlee/commit/45565e276d5511be4232c0b2c9c667db26c6a54e)), closes [#4066](https://github.com/apify/crawlee/issues/4066)
* Add an afterCommit context helper ([#4110](https://github.com/apify/crawlee/issues/4110)) ([14bbc17](https://github.com/apify/crawlee/commit/14bbc172ee9941c416472ac6443bae03818de586)), closes [#4065](https://github.com/apify/crawlee/issues/4065)
* Add skipRequest context helper ([#4158](https://github.com/apify/crawlee/issues/4158)) ([69a2c07](https://github.com/apify/crawlee/commit/69a2c07cdf2d49ed75d1b27d3f6476b3f52f45f6))
* allow binding a Session instance to a Request ([#3518](https://github.com/apify/crawlee/issues/3518)) ([52bc273](https://github.com/apify/crawlee/commit/52bc273110c577b0822977a50c4532b9deb25b33)), closes [#3446](https://github.com/apify/crawlee/issues/3446)
* allow navigation hooks to override crawling context members ([#3672](https://github.com/apify/crawlee/issues/3672)) ([a54e308](https://github.com/apify/crawlee/commit/a54e3087f1fa7bb78723f2705511f0c8569bdf3e)), closes [#3660](https://github.com/apify/crawlee/issues/3660)
* **basic-crawler:** update request retry statistics in real-time ([#3773](https://github.com/apify/crawlee/issues/3773)) ([b0237d1](https://github.com/apify/crawlee/commit/b0237d1de4a8eaab1f2f97a11b75d73bb1cfc266))
* **basic:** pass onCleanup to extendContext callbacks ([#4293](https://github.com/apify/crawlee/issues/4293)) ([a85394e](https://github.com/apify/crawlee/commit/a85394e90740bc7b7768361c39eb8dae0e6a654e))
* **core:** pass Request to onSkippedRequest ([#3992](https://github.com/apify/crawlee/issues/3992)) ([d26a7f6](https://github.com/apify/crawlee/commit/d26a7f64abb583ecc5473e2c5b6caf57dadd47d2)), closes [#3867](https://github.com/apify/crawlee/issues/3867) [#3801](https://github.com/apify/crawlee/issues/3801)
* custom `httpClient` implementation for `@crawlee/utils` and `Request` storages ([#3306](https://github.com/apify/crawlee/issues/3306)) ([b96749d](https://github.com/apify/crawlee/commit/b96749ddf2160045119b8b86a5913b6cc97a0c9b)), closes [#3030](https://github.com/apify/crawlee/issues/3030) [#3275](https://github.com/apify/crawlee/issues/3275)
* decouple log configuration from apifylog ([#3399](https://github.com/apify/crawlee/issues/3399)) ([b5bea97](https://github.com/apify/crawlee/commit/b5bea97a156b7a9d2df7fada40f7c7a4245e9e22))
* drop `useSessionPool` option, make `SessionPool` required in all crawlers ([#3478](https://github.com/apify/crawlee/issues/3478)) ([2e1e450](https://github.com/apify/crawlee/commit/2e1e450d1cfc6c0708cab92373fcc1de2109cccd)), closes [#3280](https://github.com/apify/crawlee/issues/3280)
* export `SessionPool` interface, minimize `ISession`, allow custom implementations ([#3644](https://github.com/apify/crawlee/issues/3644)) ([dcf8d6b](https://github.com/apify/crawlee/commit/dcf8d6bcb62fdb7a018f14209df6b39b0ec5ef18))
* extend the request lock from `extendTimeout` ([#4041](https://github.com/apify/crawlee/issues/4041)) ([1b31982](https://github.com/apify/crawlee/commit/1b31982541e4cf02e07457812e40accc261dc4f5))
* implement per-domain request throttling (ThrottlingRequestManager) ([#3741](https://github.com/apify/crawlee/issues/3741)) ([7bca635](https://github.com/apify/crawlee/commit/7bca6357956567bd632d9620c6caab462c3f43cd))
* Implement storage aliases ([#3636](https://github.com/apify/crawlee/issues/3636)) ([7edc793](https://github.com/apify/crawlee/commit/7edc79397ccf48e5077615996189ac872660a2f2)), closes [#3074](https://github.com/apify/crawlee/issues/3074)
* Improve sameDomainDelaySecs implementation via ThrottlingRequestManager ([#4017](https://github.com/apify/crawlee/issues/4017)) ([d50177c](https://github.com/apify/crawlee/commit/d50177c0142ba3b74c36a245ba3a721c4880486b)), closes [#3997](https://github.com/apify/crawlee/issues/3997) [#3148](https://github.com/apify/crawlee/issues/3148)
* infer router route map on the crawler & type request inputs ([#3748](https://github.com/apify/crawlee/issues/3748)) ([2070c10](https://github.com/apify/crawlee/commit/2070c102f7b103b0d77970b1955792ee1df4c103)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3851](https://github.com/apify/crawlee/issues/3851) [#3082](https://github.com/apify/crawlee/issues/3082)
* instrumentation based opentelemetry collection ([#3361](https://github.com/apify/crawlee/issues/3361)) ([3a2c288](https://github.com/apify/crawlee/commit/3a2c28835eace21d42bc8cc90d2fcb3e730da801)), closes [#2955](https://github.com/apify/crawlee/issues/2955)
* lazy-initialize `SessionPool`, drop `SessionPool.open()` ([#3513](https://github.com/apify/crawlee/issues/3513)) ([a23e79b](https://github.com/apify/crawlee/commit/a23e79bc2eddc4a987f4e3cd898952adc6357287)), closes [#3499](https://github.com/apify/crawlee/issues/3499)
* make `impit` the default HTTP client ([#3767](https://github.com/apify/crawlee/issues/3767)) ([a63239a](https://github.com/apify/crawlee/commit/a63239aaa85dce20bd4ec0441b0e6e5bc73e553a))
* Parallel sitemap discovery ([#3571](https://github.com/apify/crawlee/issues/3571)) ([9b310c7](https://github.com/apify/crawlee/commit/9b310c77d23ab01bc56f3c28351612529d82da21))
* Pass task identifiers from AutoscaledPool to IConcurrencySystem ([#4130](https://github.com/apify/crawlee/issues/4130)) ([7eb0881](https://github.com/apify/crawlee/commit/7eb08812271e334a5edb0fd0e941688d1e4cc6dd))
* redesign request timeouts and allow per-route overrides ([#3860](https://github.com/apify/crawlee/issues/3860)) ([f01b620](https://github.com/apify/crawlee/commit/f01b6203525552a49d12e6fe3d9d5eeb6a2e8a38)), closes [#2951](https://github.com/apify/crawlee/issues/2951) [#1485](https://github.com/apify/crawlee/issues/1485) [apify/apify-shared-js#669](https://github.com/apify/apify-shared-js/issues/669) [#1485](https://github.com/apify/crawlee/issues/1485) [#2951](https://github.com/apify/crawlee/issues/2951)
* replace `got`-specific `HttpRequest` with native `Request` interfaces ([#3295](https://github.com/apify/crawlee/issues/3295)) ([55b4983](https://github.com/apify/crawlee/commit/55b4983cff9f68b5b76a70b4ce0906c179a6e064)), closes [#3275](https://github.com/apify/crawlee/issues/3275) [#3071](https://github.com/apify/crawlee/issues/3071)
* reuse `Sessions` correctly in `BasicCrawler` ([#3605](https://github.com/apify/crawlee/issues/3605)) ([1cf1060](https://github.com/apify/crawlee/commit/1cf10603de1457625bf6127a98bd75a2af02e850))
* share `SessionPool` instance between crawlers ([#3499](https://github.com/apify/crawlee/issues/3499)) ([cb1b984](https://github.com/apify/crawlee/commit/cb1b9848b68b9eef7e681b4cdce43f444879cec9)), closes [#3445](https://github.com/apify/crawlee/issues/3445)
* split `enqueueLinks` into `extractLinks` + `addRequests` ([#4010](https://github.com/apify/crawlee/issues/4010)) ([6bcd06e](https://github.com/apify/crawlee/commit/6bcd06e66845a1db9efde9cc107b29b6916a1056)), closes [#3081](https://github.com/apify/crawlee/issues/3081)
* store `ProxyInfo` inside `Session` instances ([#3199](https://github.com/apify/crawlee/issues/3199)) ([14ed530](https://github.com/apify/crawlee/commit/14ed530b3cec246116620780a9e48316a458dc37)), closes [#3198](https://github.com/apify/crawlee/issues/3198)
* Transactional storage access ([#3953](https://github.com/apify/crawlee/issues/3953)) ([bb6fc1d](https://github.com/apify/crawlee/commit/bb6fc1d2c6332e3529248e1be9e9392377072cce)), closes [#3796](https://github.com/apify/crawlee/issues/3796)
* use crawler id for `Statistics` and non-default `RequestQueue`s ([#3834](https://github.com/apify/crawlee/issues/3834)) ([bf20a15](https://github.com/apify/crawlee/commit/bf20a152d7f403c4eb16f297ba490bdadc724db1)), closes [#3714](https://github.com/apify/crawlee/issues/3714)
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163)) ([32caa0c](https://github.com/apify/crawlee/commit/32caa0cc9a64f3a5d0f4b3911d91e61bc69aaac4))
* **utils:** split exports into public and /internal entry points ([#3991](https://github.com/apify/crawlee/issues/3991)) ([6a94b86](https://github.com/apify/crawlee/commit/6a94b86a38bd15a06d3f894b65a5df2ae5206bfa)), closes [#3079](https://github.com/apify/crawlee/issues/3079)

### Performance Improvements

* lazy-load `file-type` and `csv-stringify` ([#3989](https://github.com/apify/crawlee/issues/3989)) ([60c4b55](https://github.com/apify/crawlee/commit/60c4b55491ad634724f804819b9d1b22f70cf154)), closes [#3549](https://github.com/apify/crawlee/issues/3549)

### BREAKING CHANGES

* Accept a pre-configured Statistics instance in crawlers instead of an option bag ([#3966](https://github.com/apify/crawlee/issues/3966))
* Add checkReadiness() and recordPacingSignal() to IRequestManager to fix leaky abstraction of ThrottlingRequestManager ([#4061](https://github.com/apify/crawlee/issues/4061))
* Align `RequestQueueClient` interface with its Python counterpart ([#3729](https://github.com/apify/crawlee/issues/3729))
* Consolidate request manager timeouts and retries ([#4509](https://github.com/apify/crawlee/issues/4509))
* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Don't empty the request queue between run() calls ([#4056](https://github.com/apify/crawlee/issues/4056))
* Extract service management from Configuration into ServiceLocator class ([#3325](https://github.com/apify/crawlee/issues/3325))
* Finalize transition to IRequestManager and IRequestLoader ([#3719](https://github.com/apify/crawlee/issues/3719))
* give each crawler without an `id` its own `useState()` state ([#4508](https://github.com/apify/crawlee/issues/4508))
* Improve statistics-related naming ([#4109](https://github.com/apify/crawlee/issues/4109))
* Introduce the `ContextPipeline` abstraction ([#3119](https://github.com/apify/crawlee/issues/3119))
* **core:** keep a single `EventManager` per process ([#4482](https://github.com/apify/crawlee/issues/4482))
* keep crawler vocabulary out of @crawlee/core's Request ([#4148](https://github.com/apify/crawlee/issues/4148))
* Make AutoscaledPool internal ([#3947](https://github.com/apify/crawlee/issues/3947))
* Move status message handling from StorageClient to the event system ([#3818](https://github.com/apify/crawlee/issues/3818))
* Overhaul the StorageClient interface ([#3570](https://github.com/apify/crawlee/issues/3570))
* **core:** persist RequestList and SessionPool state through RecoverableState ([#4068](https://github.com/apify/crawlee/issues/4068))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* Remove mostly unused Request.userData.forefront field ([#4157](https://github.com/apify/crawlee/issues/4157))
* remove persistState from IRequestLoader interface ([#4042](https://github.com/apify/crawlee/issues/4042))
* remove the `EventEmitter` interface from `SessionPool` ([#3643](https://github.com/apify/crawlee/issues/3643))
* Rename `StorageClient` to `StorageBackend` ([#3825](https://github.com/apify/crawlee/issues/3825))
* Rename BasicCrawler.stats to statistics ([#4028](https://github.com/apify/crawlee/issues/4028))
* rename internal key-value store records ([#4487](https://github.com/apify/crawlee/issues/4487))
* Rename StorageManager to StorageInstanceManager and use it to centralize storage instance caching ([#3584](https://github.com/apify/crawlee/issues/3584))
* Split off ConcurrencySystem from AutoscaledPool ([#3917](https://github.com/apify/crawlee/issues/3917))
* The crawler following options are removed:

  - `handleRequestFunction` -> `requestHandler`
  - `handlePageFunction` -> `requestHandler`
  - `handleRequestTimeoutSecs` -> `requestHandlerTimeoutSecs`
  - `handleFailedRequestFunction` -> `failedRequestHandler`
* **core:** the crawler-only exports of `@crawlee/core` moved to
  `@crawlee/basic`.
* The crawling context no longer includes the `Error` object for failed requests. Use the second parameter of the `errorHandler` or `failedRequestHandler` callbacks to access the error.

  Previously, the crawling context extended a `Record` type, allowing to access any property. This was changed to a strict type, which means that you can only access properties that are defined in the context.
* The project is now native ESM without a CJS alternative. This is fine since all supported node versions allow `require(esm)`.

  Also all the dependencies are updated to the latest versions, including cheerio v1.
* Transactional storage access ([#3953](https://github.com/apify/crawlee/issues/3953))
* treat session errors as regular request retries ([#3631](https://github.com/apify/crawlee/issues/3631))
* unify `config` and `configuration` naming ([#3926](https://github.com/apify/crawlee/issues/3926))
* unify argument validation to zod ([#3935](https://github.com/apify/crawlee/issues/3935))
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163))
* use native private class fields and remove underscore prefixes ([#3980](https://github.com/apify/crawlee/issues/3980))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

### Bug Fixes

* **basic:** `requestManager` validation ([#4501](https://github.com/apify/crawlee/issues/4501)) ([690caf4](https://github.com/apify/crawlee/commit/690caf4f6dbb90f318893e9d0088ed197522ea21)), closes [#4500](https://github.com/apify/crawlee/issues/4500)


## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

**Note:** Version bump only for package @crawlee/basic





## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

**Note:** Version bump only for package @crawlee/basic





# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* avoid duplicate final crawler persistence ([#3866](https://github.com/apify/crawlee/issues/3866)) ([79dd6c4](https://github.com/apify/crawlee/commit/79dd6c41eff144914ddb7fa6e04a65e9b8b762e0)), closes [#3167](https://github.com/apify/crawlee/issues/3167)
* **basic-crawler:** declare `@apify/datastructures` as a dependency ([#3815](https://github.com/apify/crawlee/issues/3815)) ([4e9d227](https://github.com/apify/crawlee/commit/4e9d227d7711f10662800d4079c4f958368bc063))
* **core:** keep crawler enqueue limits when options carry explicit undefined ([#3927](https://github.com/apify/crawlee/issues/3927)) ([5f1b0ab](https://github.com/apify/crawlee/commit/5f1b0ab480f297100d2db70f646825b92f70f21a)), closes [#3924](https://github.com/apify/crawlee/issues/3924) [#3924](https://github.com/apify/crawlee/issues/3924)
* make crawler terminal status message reliably delivered ([#3733](https://github.com/apify/crawlee/issues/3733)) ([7aed264](https://github.com/apify/crawlee/commit/7aed264f1cd9e993ffab93e314e9c7318b30d43d))
* respect falsy transformRequestFunction return in context enqueueLinks ([#3925](https://github.com/apify/crawlee/issues/3925)) ([6cb4fc3](https://github.com/apify/crawlee/commit/6cb4fc392f43e7ad42d56114372eb8ad79aeff74)), closes [#3920](https://github.com/apify/crawlee/issues/3920)

### Features

* opt-in schema validation of request userData per router label ([#3851](https://github.com/apify/crawlee/issues/3851)) ([c7347f9](https://github.com/apify/crawlee/commit/c7347f94f72980b7c424fb4fc7dc8f990f360d70)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3748](https://github.com/apify/crawlee/issues/3748) [#3747](https://github.com/apify/crawlee/issues/3747) [#3082](https://github.com/apify/crawlee/issues/3082)
* type-safe router labels via per-label userData map ([#3747](https://github.com/apify/crawlee/issues/3747)) ([1124aca](https://github.com/apify/crawlee/commit/1124aca3c5eb527c097decd7263a6816c411369e)), closes [#3082](https://github.com/apify/crawlee/issues/3082)


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Bug Fixes

* correct failed requests delta count in periodic log message ([#3482](https://github.com/apify/crawlee/issues/3482)) ([a098f42](https://github.com/apify/crawlee/commit/a098f420efdcec4b1827327c012c6eb365460838))
* Correctly track the number of requests handled by a crawler ([#3410](https://github.com/apify/crawlee/issues/3410)) ([b2296ce](https://github.com/apify/crawlee/commit/b2296cea708fa1e83bfdf20d94067bfa51a2e2ed)), closes [#3083](https://github.com/apify/crawlee/issues/3083) [#3330](https://github.com/apify/crawlee/issues/3330)
* honor custom respectRobotsTxtFile userAgent in enqueueLinks ([#3578](https://github.com/apify/crawlee/issues/3578)) ([1d2528b](https://github.com/apify/crawlee/commit/1d2528b9a0e13841a0acf918e754d42862e84912))
* Prevent accidental request dropping with `maxRequestsPerCrawl` ([#3531](https://github.com/apify/crawlee/issues/3531)) ([b23319b](https://github.com/apify/crawlee/commit/b23319bbe8c171541f17f343f718867e25bdb620))





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Bug Fixes

* **core:** ensure `maxCrawlDepth` warning is logged only once ([#3337](https://github.com/apify/crawlee/issues/3337)) ([9d01334](https://github.com/apify/crawlee/commit/9d013342c539dd76783bea3cf807041445d3f8f5)), closes [#3336](https://github.com/apify/crawlee/issues/3336)
* handle multiple `BasicCrawler.stop()` calls correctly ([#3324](https://github.com/apify/crawlee/issues/3324)) ([9c0580b](https://github.com/apify/crawlee/commit/9c0580b0c6fefe6f62ce28adacab27c02e7599f1)), closes [#3257](https://github.com/apify/crawlee/issues/3257)
* suppress info message for undefined maxRequestsPerCrawl ([#3237](https://github.com/apify/crawlee/issues/3237)) ([f3d9a79](https://github.com/apify/crawlee/commit/f3d9a7967da19fc55837b2433b5dfae312e4b8a7))


### Performance Improvements

* drop `tsbuildinfo` from published packages ([#3243](https://github.com/apify/crawlee/issues/3243)) ([3450f27](https://github.com/apify/crawlee/commit/3450f27880afb9e9d857a54d9212b54c397aed91)), closes [#3239](https://github.com/apify/crawlee/issues/3239)





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)


### Bug Fixes

* await retries inside `_timeoutAndRetry` ([#3206](https://github.com/apify/crawlee/issues/3206)) ([9c1cf6d](https://github.com/apify/crawlee/commit/9c1cf6d68acd356af8b7dbd682141357d789e3fb)), closes [/github.com/apify/crawlee/pull/3188#discussion_r2410256271](https://github.com//github.com/apify/crawlee/pull/3188/issues/discussion_r2410256271)
* use shared enqueue links wrapper in `AdaptivePlaywrightCrawler` ([#3188](https://github.com/apify/crawlee/issues/3188)) ([9569d19](https://github.com/apify/crawlee/commit/9569d191933325d93f6c66754274b63fd272fc59))


### Features

* support custom `userAgent` with `respectRobotsTxtFile` ([#3226](https://github.com/apify/crawlee/issues/3226)) ([354252d](https://github.com/apify/crawlee/commit/354252dee44c5ea618a12e087acb24b9e0f555c7)), closes [#3222](https://github.com/apify/crawlee/issues/3222)





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)


### Features

* export cheerio types in all crawler packages ([#3204](https://github.com/apify/crawlee/issues/3204)) ([f05790b](https://github.com/apify/crawlee/commit/f05790b8c4e77056fd3cdbdd6d6abe3186ddf104))


### Performance Improvements

* don't await `crawler.setStatusMessage` ([#3207](https://github.com/apify/crawlee/issues/3207)) ([1a67ffb](https://github.com/apify/crawlee/commit/1a67ffbf22e0ecf034d30a2215c4bd0f0ecbf41e))





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)


### Bug Fixes

* use correct config for storage classes to avoid memory leaks ([#3144](https://github.com/apify/crawlee/issues/3144)) ([911a2eb](https://github.com/apify/crawlee/commit/911a2eb45cdb5e3fc0e6a96471af86b43bc828bf))





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)


### Bug Fixes

* don't fail `exportData` calls on empty datasets ([#3115](https://github.com/apify/crawlee/issues/3115)) ([298f170](https://github.com/apify/crawlee/commit/298f170ef032f76d5b252e2a08971bfd161a7ef5)), closes [#2734](https://github.com/apify/crawlee/issues/2734)
* respect `maxCrawlDepth` with a custom enqueueLinks `transformRequestFunction` ([#3159](https://github.com/apify/crawlee/issues/3159)) ([e2ecb74](https://github.com/apify/crawlee/commit/e2ecb745da6105d8d083b30b8b68197e53b1cf84))


### Features

* add `collectAllKeys` option for `BasicCrawler.exportData` ([#3129](https://github.com/apify/crawlee/issues/3129)) ([2ddfc9c](https://github.com/apify/crawlee/commit/2ddfc9c6108207d3289ee92fe3c5b646611cc508)), closes [#3007](https://github.com/apify/crawlee/issues/3007)
* add `TandemRequestProvider` for combined `RequestList` and `RequestQueue` usage ([#2914](https://github.com/apify/crawlee/issues/2914)) ([4ca450f](https://github.com/apify/crawlee/commit/4ca450f08b9fb69ae3b2ba3fc66361f14631b15b)), closes [#2499](https://github.com/apify/crawlee/issues/2499)





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/basic





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)


### Bug Fixes

* validation of iterables when adding requests to the queue ([#3091](https://github.com/apify/crawlee/issues/3091)) ([529a1dd](https://github.com/apify/crawlee/commit/529a1dd57278efef4fb2013e79a09fd1bc8594a5)), closes [#3063](https://github.com/apify/crawlee/issues/3063)


### Features

* add `maxCrawlDepth` crawler option ([#3045](https://github.com/apify/crawlee/issues/3045)) ([0090df9](https://github.com/apify/crawlee/commit/0090df93a12df9918d016cf2f1378f1f7d40557d)), closes [#2633](https://github.com/apify/crawlee/issues/2633)





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)

**Note:** Version bump only for package @crawlee/basic





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)


### Features

* Accept (Async)Iterables in `addRequests` methods ([#3013](https://github.com/apify/crawlee/issues/3013)) ([a4ab748](https://github.com/apify/crawlee/commit/a4ab74852c3c60bdbc96035f54b16d125220f699)), closes [#2980](https://github.com/apify/crawlee/issues/2980)
* Report links skipped because of various filter conditions ([#3026](https://github.com/apify/crawlee/issues/3026)) ([5a867bc](https://github.com/apify/crawlee/commit/5a867bc28135803b55c765ec12e6fd04017ce53d)), closes [#3016](https://github.com/apify/crawlee/issues/3016)





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)


### Bug Fixes

* Do not enqueue more links than what the crawler is capable of processing ([#2990](https://github.com/apify/crawlee/issues/2990)) ([ea094c8](https://github.com/apify/crawlee/commit/ea094c819232e0b30bc550270836d10506eb9454)), closes [#2728](https://github.com/apify/crawlee/issues/2728)





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)

**Note:** Version bump only for package @crawlee/basic





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)

**Note:** Version bump only for package @crawlee/basic





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)

**Note:** Version bump only for package @crawlee/basic





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)


### Bug Fixes

* Optimize request unlocking to get rid of unnecessary unlock calls ([#2963](https://github.com/apify/crawlee/issues/2963)) ([a433037](https://github.com/apify/crawlee/commit/a433037f307ed3490a1ef5df334f1f9a9044510d))





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)


### Bug Fixes

* respect `autoscaledPoolOptions.isTaskReadyFunction` option ([#2948](https://github.com/apify/crawlee/issues/2948)) ([fe2d206](https://github.com/apify/crawlee/commit/fe2d206b46afabb18c83e8af11fa03f085f4cd4e)), closes [#2922](https://github.com/apify/crawlee/issues/2922)
* **statistics:** track actual request.retryCount in Statistics ([#2940](https://github.com/apify/crawlee/issues/2940)) ([c9f7f54](https://github.com/apify/crawlee/commit/c9f7f5494ac4895a30b283a5defe382db0cdea26))





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)


### Features

* add `onSkippedRequest` option ([#2916](https://github.com/apify/crawlee/issues/2916)) ([764f992](https://github.com/apify/crawlee/commit/764f99203627b6a44d2ee90d623b8b0e6ecbffb5)), closes [#2910](https://github.com/apify/crawlee/issues/2910)





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)


### Bug Fixes

* rename `RobotsFile` to `RobotsTxtFile` ([#2913](https://github.com/apify/crawlee/issues/2913)) ([3160f71](https://github.com/apify/crawlee/commit/3160f717e865326476d78089d778cbc7d35aa58d)), closes [#2910](https://github.com/apify/crawlee/issues/2910)


### Features

* add `respectRobotsTxtFile` crawler option ([#2910](https://github.com/apify/crawlee/issues/2910)) ([0eabed1](https://github.com/apify/crawlee/commit/0eabed1f13070d902c2c67b340621830a7f64464))





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)


### Bug Fixes

* Simplified RequestQueueV2 implementation ([#2775](https://github.com/apify/crawlee/issues/2775)) ([d1a094a](https://github.com/apify/crawlee/commit/d1a094a47eaecbf367b222f9b8c14d7da5d3e03a)), closes [#2767](https://github.com/apify/crawlee/issues/2767) [#2700](https://github.com/apify/crawlee/issues/2700)





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)


### Bug Fixes

* destructure `CrawlerRunOptions` before passing them to `addRequests` ([#2803](https://github.com/apify/crawlee/issues/2803)) ([02a598c](https://github.com/apify/crawlee/commit/02a598c2a501957f04ca3a2362bcee289ef861c0)), closes [#2802](https://github.com/apify/crawlee/issues/2802)
* graceful `BasicCrawler` tidy-up on `CriticalError` ([#2817](https://github.com/apify/crawlee/issues/2817)) ([53331e8](https://github.com/apify/crawlee/commit/53331e82ee66274316add7cadb4afec1ce2d4bcf)), closes [#2807](https://github.com/apify/crawlee/issues/2807)


### Features

* stopping the crawlers gracefully with `BasicCrawler.stop()` ([#2792](https://github.com/apify/crawlee/issues/2792)) ([af2966f](https://github.com/apify/crawlee/commit/af2966f65caeaf4273fd0a8ab583a7857e4330ab)), closes [#2777](https://github.com/apify/crawlee/issues/2777)





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)


### Bug Fixes

* log status message timeouts to debug level ([55ee44a](https://github.com/apify/crawlee/commit/55ee44aaf5e73c2a9d96d973a4aae111ab2e0025))





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)


### Features

* allow using other HTTP clients ([#2661](https://github.com/apify/crawlee/issues/2661)) ([568c655](https://github.com/apify/crawlee/commit/568c6556d79ce91654c8a715d1d1729d7d6ed8ef)), closes [#2659](https://github.com/apify/crawlee/issues/2659)





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)


### Bug Fixes

* check `.isFinished()` before `RequestList` reads ([#2695](https://github.com/apify/crawlee/issues/2695)) ([6fa170f](https://github.com/apify/crawlee/commit/6fa170fbe16c326307b8a58c09c07f64afb64bb2))
* **core:** trigger `errorHandler` for session errors ([#2683](https://github.com/apify/crawlee/issues/2683)) ([7d72bcb](https://github.com/apify/crawlee/commit/7d72bcb36f32933c6251382e5efd28a284e9267d)), closes [#2678](https://github.com/apify/crawlee/issues/2678)





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)

**Note:** Version bump only for package @crawlee/basic





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)

**Note:** Version bump only for package @crawlee/basic





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)


### Bug Fixes

* **RequestQueueV2:** remove `inProgress` cache, rely solely on locked states ([#2601](https://github.com/apify/crawlee/issues/2601)) ([57fcb08](https://github.com/apify/crawlee/commit/57fcb0804a9f1268039d1e2b246c515ceca7e405))





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)

**Note:** Version bump only for package @crawlee/basic





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)


### Features

* Sitemap-based request list implementation ([#2498](https://github.com/apify/crawlee/issues/2498)) ([7bf8f0b](https://github.com/apify/crawlee/commit/7bf8f0bcd4cc81e02c7cc60e82dfe7a0cdd80938))





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)


### Bug Fixes

* mark `context.request.loadedUrl` and `id` as required inside the request handler ([#2531](https://github.com/apify/crawlee/issues/2531)) ([2b54660](https://github.com/apify/crawlee/commit/2b546600691d84852a2f9ef42f273cecf818d66d))





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)


### Bug Fixes

* add missing `useState` implementation into crawling context ([eec4a71](https://github.com/apify/crawlee/commit/eec4a71769f1236ca0876a4a32288241b1b63db1))
* make `crawler.log` publicly accessible ([#2526](https://github.com/apify/crawlee/issues/2526)) ([3e9e665](https://github.com/apify/crawlee/commit/3e9e6652c0b5e4d0c2707985abbad7d80336b9af))
* respect `crawler.log` when creating child logger for `Statistics` ([0a0d75d](https://github.com/apify/crawlee/commit/0a0d75d40b5f78b329589535bbe3e0e84be76a7e)), closes [#2412](https://github.com/apify/crawlee/issues/2412)





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)


### Features

* log desired concurrency in the default status message ([9f0b796](https://github.com/apify/crawlee/commit/9f0b79684d9e27e6ba29634e7da2e9a095367eda))





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)

**Note:** Version bump only for package @crawlee/basic





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)

**Note:** Version bump only for package @crawlee/basic





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)


### Bug Fixes

* `EnqueueStrategy.All` erroring with links using unsupported protocols ([#2389](https://github.com/apify/crawlee/issues/2389)) ([8db3908](https://github.com/apify/crawlee/commit/8db39080b7711ba3c27dff7fce1170ddb0ee3d05))
* do not drop statistics on migration/resurrection/resume ([#2462](https://github.com/apify/crawlee/issues/2462)) ([8ce7dd4](https://github.com/apify/crawlee/commit/8ce7dd4ae6a3718dac95e784a53bd5661c827edc))


### Features

* implement ErrorSnapshotter for error context capture ([#2332](https://github.com/apify/crawlee/issues/2332)) ([e861dfd](https://github.com/apify/crawlee/commit/e861dfdb451ae32fb1e0c7749c6b59744654b303)), closes [#2280](https://github.com/apify/crawlee/issues/2280)
* make `RequestQueue` v2 the default queue, see more on [Apify blog](https://blog.apify.com/new-apify-request-queue/) ([#2390](https://github.com/apify/crawlee/issues/2390)) ([41ae8ab](https://github.com/apify/crawlee/commit/41ae8abec1da811ae0750ac2d298e77c1e3b7b55)), closes [#2388](https://github.com/apify/crawlee/issues/2388)





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)


### Bug Fixes

* don't call `notify` in `addRequests()` ([#2425](https://github.com/apify/crawlee/issues/2425)) ([c4d5446](https://github.com/apify/crawlee/commit/c4d54469120648a592b6898f849154fda60e3d59)), closes [#2421](https://github.com/apify/crawlee/issues/2421)





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)

**Note:** Version bump only for package @crawlee/basic





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)


### Bug Fixes

* notify autoscaled pool about newly added requests ([#2400](https://github.com/apify/crawlee/issues/2400)) ([a90177d](https://github.com/apify/crawlee/commit/a90177d5207794be1d6e401d746dd4c6e5961976))


### Features

* `tieredProxyUrls` for ProxyConfiguration ([#2348](https://github.com/apify/crawlee/issues/2348)) ([5408c7f](https://github.com/apify/crawlee/commit/5408c7f60a5bf4dbdba92f2d7440e0946b94ea6e))





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)

**Note:** Version bump only for package @crawlee/basic





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)

**Note:** Version bump only for package @crawlee/basic





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)


### Bug Fixes

* declare missing dependencies on `csv-stringify` and `fs-extra` ([#2326](https://github.com/apify/crawlee/issues/2326)) ([718959d](https://github.com/apify/crawlee/commit/718959dbbe1fa69f948d0b778d0f54d9c493ab25)), closes [/github.com/redabacha/crawlee/blob/2f05ed22b203f688095300400bb0e6d03a03283c/.eslintrc.json#L50](https://github.com//github.com/redabacha/crawlee/blob/2f05ed22b203f688095300400bb0e6d03a03283c/.eslintrc.json/issues/L50)


### Features

* accessing crawler state, key-value store and named datasets via crawling context ([#2283](https://github.com/apify/crawlee/issues/2283)) ([58dd5fc](https://github.com/apify/crawlee/commit/58dd5fcc25f31bb066402c46e48a9e5e91efd5c5))
* adaptive playwright crawler ([#2316](https://github.com/apify/crawlee/issues/2316)) ([8e4218a](https://github.com/apify/crawlee/commit/8e4218ada03cf485751def46f8c465b2d2a825c7))





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)

**Note:** Version bump only for package @crawlee/basic





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)

**Note:** Version bump only for package @crawlee/basic





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)

**Note:** Version bump only for package @crawlee/basic





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)


### Features

* allow configuring crawler statistics ([#2213](https://github.com/apify/crawlee/issues/2213)) ([9fd60e4](https://github.com/apify/crawlee/commit/9fd60e4036dce720c71f2d169a8eccbc4c813a96)), closes [#1789](https://github.com/apify/crawlee/issues/1789)
* check enqueue link strategy post redirect ([#2238](https://github.com/apify/crawlee/issues/2238)) ([3c5f9d6](https://github.com/apify/crawlee/commit/3c5f9d6056158e042e12d75b2b1b21ef6c32e618)), closes [#2173](https://github.com/apify/crawlee/issues/2173)
* log cause with `retryOnBlocked` ([#2252](https://github.com/apify/crawlee/issues/2252)) ([e19a773](https://github.com/apify/crawlee/commit/e19a773693cfc5e65c1e2321bfc8b73c9844ea8b)), closes [#2249](https://github.com/apify/crawlee/issues/2249)





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)

**Note:** Version bump only for package @crawlee/basic





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)

**Note:** Version bump only for package @crawlee/basic





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)


### Features

* **core:** add `crawler.exportData()` helper ([#2166](https://github.com/apify/crawlee/issues/2166)) ([c8c09a5](https://github.com/apify/crawlee/commit/c8c09a54a712689969ff1f6bddf70f12a2a22670))
* got-scraping v4 ([#2110](https://github.com/apify/crawlee/issues/2110)) ([2f05ed2](https://github.com/apify/crawlee/commit/2f05ed22b203f688095300400bb0e6d03a03283c))





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)

**Note:** Version bump only for package @crawlee/basic





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)


### Bug Fixes

* add warning when we detect use of RL and RQ, but RQ is not provided explicitly ([#2115](https://github.com/apify/crawlee/issues/2115)) ([6fb1c55](https://github.com/apify/crawlee/commit/6fb1c5568a0bf3b6fa38045161866a32b13310ca)), closes [#1773](https://github.com/apify/crawlee/issues/1773)
* ensure the status message cannot stuck the crawler ([#2114](https://github.com/apify/crawlee/issues/2114)) ([9034f08](https://github.com/apify/crawlee/commit/9034f08106f53a70205695076e874f04f632c5bb))
* RQ request count is consistent after migration ([#2116](https://github.com/apify/crawlee/issues/2116)) ([9ab8c18](https://github.com/apify/crawlee/commit/9ab8c1874f52acc3f0337fdabd36321d0fb40b86)), closes [#1855](https://github.com/apify/crawlee/issues/1855) [#1855](https://github.com/apify/crawlee/issues/1855)





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)

**Note:** Version bump only for package @crawlee/basic





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)


### Bug Fixes

* session pool leaks memory on multiple crawler runs ([#2083](https://github.com/apify/crawlee/issues/2083)) ([b96582a](https://github.com/apify/crawlee/commit/b96582a200e25ec11124da1f7f84a2b16b64d133)), closes [#2074](https://github.com/apify/crawlee/issues/2074) [#2031](https://github.com/apify/crawlee/issues/2031)


### Features

* Request Queue v2 ([#1975](https://github.com/apify/crawlee/issues/1975)) ([70a77ee](https://github.com/apify/crawlee/commit/70a77ee15f984e9ae67cd584fc58ace7e55346db)), closes [#1365](https://github.com/apify/crawlee/issues/1365)





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)


### Features

* remove side effect from the deprecated error context augmentation ([#2069](https://github.com/apify/crawlee/issues/2069)) ([f9fb5c4](https://github.com/apify/crawlee/commit/f9fb5c42ecb14f8d0845a15982d204bd2b5b228f))





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)


### Bug Fixes

* **browser-pool:** improve error handling when browser is not found ([#2050](https://github.com/apify/crawlee/issues/2050)) ([282527f](https://github.com/apify/crawlee/commit/282527f31bb366a4e52463212f652dcf6679b6c3)), closes [#1459](https://github.com/apify/crawlee/issues/1459)
* clean up `inProgress` cache when delaying requests via `sameDomainDelaySecs` ([#2045](https://github.com/apify/crawlee/issues/2045)) ([f63ccc0](https://github.com/apify/crawlee/commit/f63ccc018c9e9046531287c47d11283a8e71a6ad))
* pin all internal dependencies ([#2041](https://github.com/apify/crawlee/issues/2041)) ([d6f2b17](https://github.com/apify/crawlee/commit/d6f2b172d4a6776137c7893ca798d5b4a9408e79)), closes [#2040](https://github.com/apify/crawlee/issues/2040)
* respect current config when creating implicit `RequestQueue` instance ([845141d](https://github.com/apify/crawlee/commit/845141d921c10dd5fb121a499bb1b24f5eb3ff04)), closes [#2043](https://github.com/apify/crawlee/issues/2043)


### Features

* **core:** add default dataset helpers to `BasicCrawler` ([#2057](https://github.com/apify/crawlee/issues/2057)) ([e2a7544](https://github.com/apify/crawlee/commit/e2a7544ddf775db023ca25553d21cb73484fcd8c))





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)

**Note:** Version bump only for package @crawlee/basic





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)


### Features

* exceeding maxSessionRotations calls failedRequestHandler ([#2029](https://github.com/apify/crawlee/issues/2029)) ([b1cb108](https://github.com/apify/crawlee/commit/b1cb108882ab28d956adfc3d77ba9813507823f6)), closes [#2028](https://github.com/apify/crawlee/issues/2028)





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Features

* add support for `sameDomainDelay` ([#2003](https://github.com/apify/crawlee/issues/2003)) ([e796883](https://github.com/apify/crawlee/commit/e79688324790e5d07fc11192769cf051617e96e4)), closes [#1993](https://github.com/apify/crawlee/issues/1993)
* **basic-crawler:** allow configuring the automatic status message ([#2001](https://github.com/apify/crawlee/issues/2001)) ([3eb4e4c](https://github.com/apify/crawlee/commit/3eb4e4c558b4bc0673fbff75b1db19c46004a1da))
* retire session on proxy error ([#2002](https://github.com/apify/crawlee/issues/2002)) ([8c0928b](https://github.com/apify/crawlee/commit/8c0928b24ceabefc454f8114ac30a27023709010)), closes [#1912](https://github.com/apify/crawlee/issues/1912)





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)


### Bug Fixes

* **basic-crawler:** limit `internalTimeoutMillis` in addition to `requestHandlerTimeoutMillis` ([#1981](https://github.com/apify/crawlee/issues/1981)) ([8122622](https://github.com/apify/crawlee/commit/8122622c3054a0e0e0c1869ba462276cbead8090)), closes [#1766](https://github.com/apify/crawlee/issues/1766)


### Features

* **core:** add `RequestQueue.addRequestsBatched()` that is non-blocking ([#1996](https://github.com/apify/crawlee/issues/1996)) ([c85485d](https://github.com/apify/crawlee/commit/c85485d6ca2bb61cfebb24a2ad99e0b3ba5c069b)), closes [#1995](https://github.com/apify/crawlee/issues/1995)
* retryOnBlocked detects blocked webpage ([#1956](https://github.com/apify/crawlee/issues/1956)) ([766fa9b](https://github.com/apify/crawlee/commit/766fa9b88029e9243a7427075384c1abe85c70c8))





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)

**Note:** Version bump only for package @crawlee/basic





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)

**Note:** Version bump only for package @crawlee/basic





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)


### Bug Fixes

* set status message every 5 seconds and log it via debug level ([#1918](https://github.com/apify/crawlee/issues/1918)) ([32aede6](https://github.com/apify/crawlee/commit/32aede6bbaa25b402e6e9cee9d3aa44722b1cfd0))


### Features

* **core:** add `Request.maxRetries` to allow overriding the `maxRequestRetries` ([#1925](https://github.com/apify/crawlee/issues/1925)) ([c5592db](https://github.com/apify/crawlee/commit/c5592db0f8094de27c46ad993bea2c1ab1f61385))





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)


### Bug Fixes

* respect config object when creating `SessionPool` ([#1881](https://github.com/apify/crawlee/issues/1881)) ([db069df](https://github.com/apify/crawlee/commit/db069df80bc183c6b861c9ac82f1e278e57ea92b))


### Features

* allow running single crawler instance multiple times ([#1844](https://github.com/apify/crawlee/issues/1844)) ([9e6eb1e](https://github.com/apify/crawlee/commit/9e6eb1e32f582a8837311aac12cc1d657432f3fa)), closes [#765](https://github.com/apify/crawlee/issues/765)
* **router:** allow inline router definition ([#1877](https://github.com/apify/crawlee/issues/1877)) ([2d241c9](https://github.com/apify/crawlee/commit/2d241c9f88964ebd41a181069c378b6b7b5bf262))





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)


### Bug Fixes

* start status message logger after the crawl actually starts ([5d1df7a](https://github.com/apify/crawlee/commit/5d1df7aae00d0d6ca29338723f92b77cff667354))
* status message - total requests ([#1842](https://github.com/apify/crawlee/issues/1842)) ([710f734](https://github.com/apify/crawlee/commit/710f7347623619057e99abf539f0ccf78de41bbc))





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)


### Features

* add basic support for `setStatusMessage` ([#1790](https://github.com/apify/crawlee/issues/1790)) ([c318980](https://github.com/apify/crawlee/commit/c318980ec11d211b1a5c9e6bdbe76198c5d895be))
* move the status message implementation to Crawlee, noop in storage ([#1808](https://github.com/apify/crawlee/issues/1808)) ([99c3fdc](https://github.com/apify/crawlee/commit/99c3fdc18030b7898e6b6d149d6d94fab7881f09))





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)

**Note:** Version bump only for package @crawlee/basic





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)

**Note:** Version bump only for package @crawlee/basic





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Bug Fixes

* declare missing dependency on `tslib` ([27e96c8](https://github.com/apify/crawlee/commit/27e96c80c26e7fc31809a4b518d699573cb8c662)), closes [#1747](https://github.com/apify/crawlee/issues/1747)





## [3.1.4](https://github.com/apify/crawlee/compare/v3.1.3...v3.1.4) (2022-12-14)


### Bug Fixes

* session.markBad() on requestHandler error ([#1709](https://github.com/apify/crawlee/issues/1709)) ([e87eb1f](https://github.com/apify/crawlee/commit/e87eb1f2ccd9585f8d53cb03ec671cedf23a06b4)), closes [#1635](https://github.com/apify/crawlee/issues/1635) [/github.com/apify/crawlee/blob/5ff04faa85c3a6b6f02cd58a91b46b80610d8ae6/packages/browser-crawler/src/internals/browser-crawler.ts#L524](https://github.com//github.com/apify/crawlee/blob/5ff04faa85c3a6b6f02cd58a91b46b80610d8ae6/packages/browser-crawler/src/internals/browser-crawler.ts/issues/L524)





## [3.1.3](https://github.com/apify/crawlee/compare/v3.1.2...v3.1.3) (2022-12-07)


### Bug Fixes

* remove memory leaks from migration event handling ([#1679](https://github.com/apify/crawlee/issues/1679)) ([49bba25](https://github.com/apify/crawlee/commit/49bba252ebc348b61eac3895155361f7d394db36)), closes [#1670](https://github.com/apify/crawlee/issues/1670)


### Features

* always show error origin if inside the userland ([#1677](https://github.com/apify/crawlee/issues/1677)) ([bbe9045](https://github.com/apify/crawlee/commit/bbe9045d550f95138d570522f6f469eae2d146d0))





## 3.1.2 (2022-11-15)

**Note:** Version bump only for package @crawlee/basic





## 3.1.1 (2022-11-07)

**Note:** Version bump only for package @crawlee/basic





# 3.1.0 (2022-10-13)

**Note:** Version bump only for package @crawlee/basic





## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)

**Note:** Version bump only for package @crawlee/basic
