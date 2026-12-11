# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* `KVS.getPublicUrl()` reads the public URL directly from storage client ([#3286](https://github.com/apify/crawlee/issues/3286)) ([34d579b](https://github.com/apify/crawlee/commit/34d579b9fdf35d58da1531ab56e21a141be7c279)), closes [#3272](https://github.com/apify/crawlee/issues/3272) [#3076](https://github.com/apify/crawlee/issues/3076)
* `RequestManagerTandem` returns correct total count ([#3804](https://github.com/apify/crawlee/issues/3804)) ([6c2fec0](https://github.com/apify/crawlee/commit/6c2fec05f99b8abfb7840f967962302920b25e4f))
* `sendRequest` uses correct `Session` instance and allows for overrides ([#3313](https://github.com/apify/crawlee/issues/3313)) ([db31875](https://github.com/apify/crawlee/commit/db31875811e08ecc73954c5065da5e72ceed645a)), closes [#3117](https://github.com/apify/crawlee/issues/3117)
* **adaptive-crawler:** Unify deferred cleanup order with BasicCrawler ([#4328](https://github.com/apify/crawlee/issues/4328)) ([8bdd6b0](https://github.com/apify/crawlee/commit/8bdd6b0b9582c96482ad44339fdaefea485169a3))
* **adaptive:** Handle ignoreTlsErrors, additionalMimeTypes and ignoreIframes options ([#4517](https://github.com/apify/crawlee/issues/4517)) ([54f2463](https://github.com/apify/crawlee/commit/54f2463a31dfd4a7d2917be2d1b6db63707e2b5c)), closes [#4260](https://github.com/apify/crawlee/issues/4260)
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
* **browser-crawler:** persist session cookies after requestHandler ([#3939](https://github.com/apify/crawlee/issues/3939)) ([fb39222](https://github.com/apify/crawlee/commit/fb392227a9b9ca508f71a57381007864602a30db))
* **browser-pool:** apply `Session.fingerprint` hints when launching browsers ([#4390](https://github.com/apify/crawlee/issues/4390)) ([217ae12](https://github.com/apify/crawlee/commit/217ae12f57dcce3b69f8fd9becc9fe469519e2d3)), closes [#4333](https://github.com/apify/crawlee/issues/4333)
* **browser-pool:** bind the local proxy server to the loopback interface ([#4441](https://github.com/apify/crawlee/issues/4441)) ([ab8fd2f](https://github.com/apify/crawlee/commit/ab8fd2f4e8eb430b48e3ad547347a1d3545ab956))
* **browser-pool:** make PlaywrightBrowser.browserType() return the browser type ([#3981](https://github.com/apify/crawlee/issues/3981)) ([d95cf20](https://github.com/apify/crawlee/commit/d95cf20a677df0d9ed8e2f58ad05fe10541f9797))
* **browser-pool:** survive a page.close() that never settles ([#4116](https://github.com/apify/crawlee/issues/4116)) ([3924163](https://github.com/apify/crawlee/commit/3924163a817b428e3cab692140e4047a12c4c69f))
* **browser-pool:** use protocol+host instead of url.origin for SOCKS proxy server ([#4290](https://github.com/apify/crawlee/issues/4290)) ([6911e6b](https://github.com/apify/crawlee/commit/6911e6bb41f61fcc430d1443d120ae60b459f538)), closes [#4289](https://github.com/apify/crawlee/issues/4289)
* check robots.txt only for links that pass the enqueue filters ([#4388](https://github.com/apify/crawlee/issues/4388)) ([80236d9](https://github.com/apify/crawlee/commit/80236d98298054398830fb5e71dd253e807ad8a3)), closes [#4385](https://github.com/apify/crawlee/issues/4385)
* clean-up cookie handling precedence rules ([#3517](https://github.com/apify/crawlee/issues/3517)) ([1783146](https://github.com/apify/crawlee/commit/1783146a20c659f3e2083f62793675a0d3a45466)), closes [#2744](https://github.com/apify/crawlee/issues/2744)
* close the page of a timed-out adaptive browser attempt right away ([#4371](https://github.com/apify/crawlee/issues/4371)) ([80ec501](https://github.com/apify/crawlee/commit/80ec50162041cac8f85edbcc0031466ae4b68541)), closes [#4370](https://github.com/apify/crawlee/issues/4370)
* **core:** accept null fields in stored requests ([#4306](https://github.com/apify/crawlee/issues/4306)) ([fe60af7](https://github.com/apify/crawlee/commit/fe60af70483a8fa81ae6f7f697c591248337ee61)), closes [#4304](https://github.com/apify/crawlee/issues/4304)
* **core:** default Dataset.exportTo to JSON ([#4413](https://github.com/apify/crawlee/issues/4413)) ([89c3de0](https://github.com/apify/crawlee/commit/89c3de0ce48e9cc4e30cfca3a6230660687dc3dd))
* **core:** give each request its own copy of userData ([#4319](https://github.com/apify/crawlee/issues/4319)) ([270c713](https://github.com/apify/crawlee/commit/270c713d74c44a64b1da5471f389dabc794b6bda)), closes [#4318](https://github.com/apify/crawlee/issues/4318)
* **core:** honour domain backoff for requests the wrapped manager holds ([#4040](https://github.com/apify/crawlee/issues/4040)) ([dbe57fb](https://github.com/apify/crawlee/commit/dbe57fb09ca607ad59dcf998f3925ef9ac3bb26c))
* **core:** keep a single `EventManager` per process ([#4482](https://github.com/apify/crawlee/issues/4482)) ([0f0b7b0](https://github.com/apify/crawlee/commit/0f0b7b05810c98e2c4745a85dd88fef9e0bb1cc8)), closes [#4224](https://github.com/apify/crawlee/issues/4224)
* **core:** keep descending memory dataset pages from repeating newer items ([#4301](https://github.com/apify/crawlee/issues/4301)) ([912e7e3](https://github.com/apify/crawlee/commit/912e7e3c317c316b595939400831b5689f5b287f)), closes [#4300](https://github.com/apify/crawlee/issues/4300)
* **core:** log a warning on malformed cookie fragments in `mergeCookies` ([#3850](https://github.com/apify/crawlee/issues/3850)) ([4631399](https://github.com/apify/crawlee/commit/46313998b82099207b59b4d0a21e6e87aaa9c97d))
* **core:** log background request-batch failures instead of swallowing them ([#4103](https://github.com/apify/crawlee/issues/4103)) ([c703230](https://github.com/apify/crawlee/commit/c7032308b2736367dd566938738844361e363664))
* **core:** make `Dataset.backend` public like the other storages ([#4465](https://github.com/apify/crawlee/issues/4465)) ([efed155](https://github.com/apify/crawlee/commit/efed15546832c025d5978cd890e6118f9f8b5629)), closes [#4454](https://github.com/apify/crawlee/issues/4454)
* **core:** make skipNavigation request bookkeeping proxy-safe ([#4099](https://github.com/apify/crawlee/issues/4099)) ([73ee995](https://github.com/apify/crawlee/commit/73ee99530e794b8ac4ba363f5956bba72874add3))
* **core:** persist recoverable state outside any storage transaction ([#4431](https://github.com/apify/crawlee/issues/4431)) ([8ef9ecf](https://github.com/apify/crawlee/commit/8ef9ecf5dac7d74b2e4cb725f6ddfb5af0c77f60)), closes [apify/apify-sdk-js#843](https://github.com/apify/apify-sdk-js/issues/843)
* **core:** preserve subclass overrides when binding methods to a scoped service locator ([#3951](https://github.com/apify/crawlee/issues/3951)) ([9667ab4](https://github.com/apify/crawlee/commit/9667ab401731e60d197add4daf0ba3057029cf14)), closes [#3803](https://github.com/apify/crawlee/issues/3803) [#3934](https://github.com/apify/crawlee/issues/3934)
* **core:** read crawlee.json saved with a UTF-8 BOM ([#4307](https://github.com/apify/crawlee/issues/4307)) ([2369a31](https://github.com/apify/crawlee/commit/2369a314e619c7031833d35c67684de7aeb5f325))
* **core:** read memory and cpu limits from the whole cgroup hierarchy ([#4347](https://github.com/apify/crawlee/issues/4347)) ([94c14f6](https://github.com/apify/crawlee/commit/94c14f67ffa093f820d327a7df856186a4413c92)), closes [#4057](https://github.com/apify/crawlee/issues/4057) [#4208](https://github.com/apify/crawlee/issues/4208)
* **core:** return `undefined` from the memory queue for requests that are not in progress ([#4470](https://github.com/apify/crawlee/issues/4470)) ([1c2a458](https://github.com/apify/crawlee/commit/1c2a458b08416f6a841d15b324b80c2d07b5e95c)), closes [#4453](https://github.com/apify/crawlee/issues/4453)
* **core:** stop draining async iterables after maxNewRequests is exhausted ([#3579](https://github.com/apify/crawlee/issues/3579)) ([5e834e9](https://github.com/apify/crawlee/commit/5e834e96255a76bee131c902bc21b60dba651513))
* **core:** stop scanning handled requests in the in-memory request queue ([#4083](https://github.com/apify/crawlee/issues/4083)) ([fde8d84](https://github.com/apify/crawlee/commit/fde8d84c46a2fbe6dfd71baa23ccd29b9d160999)), closes [#2406](https://github.com/apify/crawlee/issues/2406) [#2406](https://github.com/apify/crawlee/issues/2406)
* declare own `CookieJar` types in `@crawlee/types` ([#3978](https://github.com/apify/crawlee/issues/3978)) ([dd7748d](https://github.com/apify/crawlee/commit/dd7748d649c4056cfdc8532dc8608999bd5c9a7b)), closes [#3945](https://github.com/apify/crawlee/issues/3945)
* Deflake tests under high concurrency ([#4059](https://github.com/apify/crawlee/issues/4059)) ([73ee2b8](https://github.com/apify/crawlee/commit/73ee2b87dbda28ff694683b98058d5213009e8b7))
* detect the AWS WAF challenge and CAPTCHA with `retryOnBlocked` ([#4184](https://github.com/apify/crawlee/issues/4184)) ([eda7b94](https://github.com/apify/crawlee/commit/eda7b9480c69aa464f66a650fc73d377baad351c)), closes [#4183](https://github.com/apify/crawlee/issues/4183) [#2277](https://github.com/apify/crawlee/issues/2277) [#4170](https://github.com/apify/crawlee/issues/4170) [#2256](https://github.com/apify/crawlee/issues/2256)
* disable storage access on `requestHandler` timeouts ([#3788](https://github.com/apify/crawlee/issues/3788)) ([4f0c4c4](https://github.com/apify/crawlee/commit/4f0c4c452ddcd15538ff8d6f118b57474b78482b))
* Do not store proxy passwords in persisted SessionPool state ([#4532](https://github.com/apify/crawlee/issues/4532)) ([f3cc422](https://github.com/apify/crawlee/commit/f3cc422ac30655cc6b6c3998fab171590aef488e))
* don't check record existence in getPublicUrl() ([#4086](https://github.com/apify/crawlee/issues/4086)) ([e872b81](https://github.com/apify/crawlee/commit/e872b81fdb229d43479bd7a980af4c1660859b42))
* Don't empty the request queue between run() calls ([#4056](https://github.com/apify/crawlee/issues/4056)) ([5656fed](https://github.com/apify/crawlee/commit/5656fed0f54cb4ac3ec91f82270fed25f96e1773))
* don't give up on a stalled domain while another one is cooling down ([#4325](https://github.com/apify/crawlee/issues/4325)) ([d10a420](https://github.com/apify/crawlee/commit/d10a4200aa1ee69a4dbf51b1f384bf368ab5745f))
* don't hang on requests that cannot be loaded from the queue ([#4305](https://github.com/apify/crawlee/issues/4305)) ([f890fa6](https://github.com/apify/crawlee/commit/f890fa635d0edafe4a9d61fa460031ddc5cd0e7b)), closes [#4304](https://github.com/apify/crawlee/issues/4304)
* don't preallocate 16 MB for every request queue's dedup cache ([#4519](https://github.com/apify/crawlee/issues/4519)) ([a714ce6](https://github.com/apify/crawlee/commit/a714ce67663617272ae316a38de2a316b3267f72)), closes [#3120](https://github.com/apify/crawlee/issues/3120) [#4518](https://github.com/apify/crawlee/issues/4518)
* don't ship `idcac-playwright` as a hard dependency ([#3977](https://github.com/apify/crawlee/issues/3977)) ([c596d23](https://github.com/apify/crawlee/commit/c596d23872c11f3d064f01a9589b25b0e230de0a))
* don't time out `GotScrapingHttpClient` requests after 60 seconds ([#4376](https://github.com/apify/crawlee/issues/4376)) ([484580a](https://github.com/apify/crawlee/commit/484580ad4d8569e48b70e1942eaa5a5b742fcbd0)), closes [#4373](https://github.com/apify/crawlee/issues/4373)
* **e2e:** repair E2E test infrastructure for pnpm + crawlee v4 ([#3805](https://github.com/apify/crawlee/issues/3805)) ([08ac4fe](https://github.com/apify/crawlee/commit/08ac4fe49ba6bf87c700803e94df8aa98a4fd8ad))
* expand shadow roots without modifying the page ([#4436](https://github.com/apify/crawlee/issues/4436)) ([9336059](https://github.com/apify/crawlee/commit/93360590d460f3581ccc90efb89974b21b262528))
* fetch robots.txt through the crawler's HTTP client like a browser ([#4218](https://github.com/apify/crawlee/issues/4218)) ([e4c8964](https://github.com/apify/crawlee/commit/e4c89640d25d5c123d7ffab6e7f35085fc5ff559))
* Fix `skipNavigation` behavior in `HttpCrawler` subclasses ([#3381](https://github.com/apify/crawlee/issues/3381)) ([d9b5fe0](https://github.com/apify/crawlee/commit/d9b5fe08038a26abffd341cf9fe4490174d1059c)), closes [#3304](https://github.com/apify/crawlee/issues/3304)
* Fix AutoscaledPool.pause time units ([#4461](https://github.com/apify/crawlee/issues/4461)) ([b01618d](https://github.com/apify/crawlee/commit/b01618dfa6e23db411e5d860acdb5a0c930b5b99)), closes [#4448](https://github.com/apify/crawlee/issues/4448)
* Fix ErrorHandler type ([#3881](https://github.com/apify/crawlee/issues/3881)) ([5098248](https://github.com/apify/crawlee/commit/50982482e9c39152432a08b7f6152aa0cac7f7fd)), closes [#3424](https://github.com/apify/crawlee/issues/3424)
* Fix file download hang ([#3411](https://github.com/apify/crawlee/issues/3411)) ([6b507b8](https://github.com/apify/crawlee/commit/6b507b8c10bfea47ce9fe3d3789dcdff739b04ef)), closes [#3325](https://github.com/apify/crawlee/issues/3325)
* Fix getValue decoding ([#4537](https://github.com/apify/crawlee/issues/4537)) ([1c6a922](https://github.com/apify/crawlee/commit/1c6a9226122dfa53699bd414fd518b8191fb6ede)), closes [#4530](https://github.com/apify/crawlee/issues/4530)
* Fix purgeOnStart on aliased storages ([#4013](https://github.com/apify/crawlee/issues/4013)) ([4dbce0a](https://github.com/apify/crawlee/commit/4dbce0a6b092d7d6996f4e56b5b36d02b06afb40)), closes [#3998](https://github.com/apify/crawlee/issues/3998) [#3741](https://github.com/apify/crawlee/issues/3741)
* Fix repeated Storage.open() using the legacy idOrName parameter ([#3808](https://github.com/apify/crawlee/issues/3808)) ([43effa1](https://github.com/apify/crawlee/commit/43effa186da09d480a7891d84cc4a75129847531)), closes [#3792](https://github.com/apify/crawlee/issues/3792)
* **fs-storage:** honor the configured input key for bare-file reads and purge ([#4118](https://github.com/apify/crawlee/issues/4118)) ([10a49f1](https://github.com/apify/crawlee/commit/10a49f1b970f30c3a25dd44aedf73068f973def2))
* **fs-storage:** only probe bare INPUT and INPUT.json for run input ([#4120](https://github.com/apify/crawlee/issues/4120)) ([0b2ac45](https://github.com/apify/crawlee/commit/0b2ac45323d7be8d9d3d146d4873cec1cafdc095))
* give each crawler without an `id` its own `useState()` state ([#4508](https://github.com/apify/crawlee/issues/4508)) ([09f3e92](https://github.com/apify/crawlee/commit/09f3e9251db3e4d5ce05472957eea0ea6dc93d47)), closes [#3024](https://github.com/apify/crawlee/issues/3024)
* Handle exceptions from addBatchOfRequests ([#4523](https://github.com/apify/crawlee/issues/4523)) ([8287f4a](https://github.com/apify/crawlee/commit/8287f4a14376d73b84d76f808f212028e607d9c5)), closes [#4509](https://github.com/apify/crawlee/issues/4509)
* honor `followRedirect` in `sendRequest` and drop the unused `encoding` option ([#4469](https://github.com/apify/crawlee/issues/4469)) ([ae4e1c0](https://github.com/apify/crawlee/commit/ae4e1c09ee457cd52070e8c2a301c3f315b564cc)), closes [#4449](https://github.com/apify/crawlee/issues/4449)
* **http-client:** do not forward credentials across cross-origin redirects ([#4137](https://github.com/apify/crawlee/issues/4137)) ([f13d499](https://github.com/apify/crawlee/commit/f13d4990e850475347414b9e2373eca541d6ae79)), closes [#4134](https://github.com/apify/crawlee/issues/4134)
* **http-client:** do not reuse cookies of the previous hop on same-origin redirects ([#4154](https://github.com/apify/crawlee/issues/4154)) ([beaf123](https://github.com/apify/crawlee/commit/beaf123a639361b58b0939e80045cb6df10fbe5b)), closes [#4151](https://github.com/apify/crawlee/issues/4151)
* **http-client:** keep HEAD on a 303 redirect ([#4414](https://github.com/apify/crawlee/issues/4414)) ([59f3d66](https://github.com/apify/crawlee/commit/59f3d66349ebaa94a1cdd64da4e7ceeab9a8b290))
* **http-client:** replay the request body on redirects without throwing ([#4136](https://github.com/apify/crawlee/issues/4136)) ([3d48f47](https://github.com/apify/crawlee/commit/3d48f47b454da36e1eff7f4d2bc5aeb3d4a09255)), closes [#4133](https://github.com/apify/crawlee/issues/4133)
* **http-crawler:** forward the context proxy URL to the HTTP client ([#4152](https://github.com/apify/crawlee/issues/4152)) ([b4e6f21](https://github.com/apify/crawlee/commit/b4e6f2158b6f0d7f581fe3afc6eecedec64bcf0e)), closes [#3295](https://github.com/apify/crawlee/issues/3295) [#4140](https://github.com/apify/crawlee/issues/4140)
* **http:** release the connection when a post-navigation hook fails ([#4528](https://github.com/apify/crawlee/issues/4528)) ([2a7ca45](https://github.com/apify/crawlee/commit/2a7ca451008e6b6a46de45cba913211be79116a7))
* **http:** verify TLS certificates by default ([#4317](https://github.com/apify/crawlee/issues/4317)) ([5a889d2](https://github.com/apify/crawlee/commit/5a889d2733f0620f59353074cfcdd90c8dd141b0))
* improve ServiceConflictError message readability ([#3480](https://github.com/apify/crawlee/issues/3480)) ([6456a64](https://github.com/apify/crawlee/commit/6456a648ba9a7ae90134074ea6d0d4c2b0160166))
* Invoke deferred cleanup after error handling ([#3876](https://github.com/apify/crawlee/issues/3876)) ([de94603](https://github.com/apify/crawlee/commit/de946038debb7b7b5917936e5eaa71544479c7e2)), closes [#3873](https://github.com/apify/crawlee/issues/3873)
* keep a crawler's default statistics off a standalone `Statistics`' persist key ([#4299](https://github.com/apify/crawlee/issues/4299)) ([06929f1](https://github.com/apify/crawlee/commit/06929f1ab7ba2c7f25b2417cc80f1c5903250af5)), closes [#4295](https://github.com/apify/crawlee/issues/4295)
* keep FileDownload downloads from timing out at 30 s ([#4404](https://github.com/apify/crawlee/issues/4404)) ([08875f7](https://github.com/apify/crawlee/commit/08875f7cc0d78b0b19608d9efe388422ab2e2878)), closes [#4215](https://github.com/apify/crawlee/issues/4215)
* keep the adaptive crawler's detection rerun from seeing afterStorageCommit writes ([#4310](https://github.com/apify/crawlee/issues/4310)) ([79ae888](https://github.com/apify/crawlee/commit/79ae8889a274af6f2d88116ab06250381064a071)), closes [#4296](https://github.com/apify/crawlee/issues/4296) [#4309](https://github.com/apify/crawlee/issues/4309)
* keep the impit client from timing out before the crawler's deadline ([#4215](https://github.com/apify/crawlee/issues/4215)) ([6655629](https://github.com/apify/crawlee/commit/6655629d7a65de59a80dcc610f56c37743970880)), closes [#4181](https://github.com/apify/crawlee/issues/4181)
* let the adaptive crawler's navigation window be set and extended ([#4219](https://github.com/apify/crawlee/issues/4219)) ([7038553](https://github.com/apify/crawlee/commit/7038553c009b2dafc6ebcf48b9396d9480f1245c)), closes [#4182](https://github.com/apify/crawlee/issues/4182) [#4088](https://github.com/apify/crawlee/issues/4088)
* **linkedom-crawler:** declare cheerio as a dependency ([#3620](https://github.com/apify/crawlee/issues/3620)) ([9ffa53c](https://github.com/apify/crawlee/commit/9ffa53c7b9a48efeebd95b507eedb6c65ea9e2d1)), closes [apify/apify-sdk-js#597](https://github.com/apify/apify-sdk-js/issues/597)
* log warning on sharing `useState()`, add `id` option to `BasicCrawler` ([#3309](https://github.com/apify/crawlee/issues/3309)) ([58eb9fa](https://github.com/apify/crawlee/commit/58eb9fa29bbffd30d7247022c1b8ce15023e2633)), closes [#3024](https://github.com/apify/crawlee/issues/3024)
* Make response and enqueueLinks in adaptive crawler context consistent ([#4279](https://github.com/apify/crawlee/issues/4279)) ([a2029cd](https://github.com/apify/crawlee/commit/a2029cdcb15c4e8646a1d9179a8a5fbd101efda6)), closes [#4273](https://github.com/apify/crawlee/issues/4273)
* **memory-storage:** return independent copies from dataset and key-value store ([#4372](https://github.com/apify/crawlee/issues/4372)) ([1842423](https://github.com/apify/crawlee/commit/184242357fd9bab786fe5c933ee8e290e626da1a))
* **memory-storage:** store JSON snapshots in `DatasetClient.pushData()` ([#3831](https://github.com/apify/crawlee/issues/3831)) ([d0c5803](https://github.com/apify/crawlee/commit/d0c5803468a51c03f6e422a938756301b61579b8))
* Migrate StagehandCrawler to ContextPipeline ([b821af2](https://github.com/apify/crawlee/commit/b821af2fb2ef9a2e468f01c5a14c75f3bf5b0e60))
* pass restored `ProxyInfo` to `newProxyInfo` ([#4198](https://github.com/apify/crawlee/issues/4198)) ([d401355](https://github.com/apify/crawlee/commit/d401355e3810511e227af2100686f1fc83f91db2)), closes [apify/apify-sdk-js#760](https://github.com/apify/apify-sdk-js/issues/760)
* patch `GotScrapingHttpClient` header handling and proxies ([#3308](https://github.com/apify/crawlee/issues/3308)) ([57d1f43](https://github.com/apify/crawlee/commit/57d1f43e069584cfa8ce81bf79cee5649bd730a1)), closes [#2917](https://github.com/apify/crawlee/issues/2917)
* **playwright:** add `extractLinks` and type the `enqueueLinks` result on the adaptive crawler context ([#4468](https://github.com/apify/crawlee/issues/4468)) ([7071fcc](https://github.com/apify/crawlee/commit/7071fcca528f8e063b5a1b0642806246068c1cdd)), closes [#4452](https://github.com/apify/crawlee/issues/4452)
* **playwright:** give the adaptive error handlers the failed attempt's context ([#4389](https://github.com/apify/crawlee/issues/4389)) ([7b0245f](https://github.com/apify/crawlee/commit/7b0245f9f0e705d5ab680fa2f74f961af944c705)), closes [#4386](https://github.com/apify/crawlee/issues/4386) [#3873](https://github.com/apify/crawlee/issues/3873) [#4371](https://github.com/apify/crawlee/issues/4371)
* **playwright:** handle adaptive browser responses without a body ([#4387](https://github.com/apify/crawlee/issues/4387)) ([4774033](https://github.com/apify/crawlee/commit/477403367a4adb75967092a06aa6e0dc94c11ae6)), closes [#4384](https://github.com/apify/crawlee/issues/4384) [#4279](https://github.com/apify/crawlee/issues/4279)
* **playwright:** include downloads started by navigation in `listDownloads()` ([#4456](https://github.com/apify/crawlee/issues/4456)) ([c3b2ef4](https://github.com/apify/crawlee/commit/c3b2ef42fa35a40b385e42ee9d7b34c320a7b5c8))
* **playwright:** keep detecting a Cloudflare challenge that navigates itself ([#4170](https://github.com/apify/crawlee/issues/4170)) ([f90b51c](https://github.com/apify/crawlee/commit/f90b51c9841eb31124e1cd89a1dffd250d842d33))
* **playwright:** keep repeated headers in the adaptive browser response ([#4321](https://github.com/apify/crawlee/issues/4321)) ([c95035a](https://github.com/apify/crawlee/commit/c95035a114c424542a70d9215f07644a8d21b496))
* **playwright:** poll for late-rendered Cloudflare challenge markup ([#4031](https://github.com/apify/crawlee/issues/4031)) ([c44bb72](https://github.com/apify/crawlee/commit/c44bb729cbc95c61bea6e7a0ab6e47670c4eff93))
* **playwright:** track and drain in-flight rendering detections on teardown ([#4100](https://github.com/apify/crawlee/issues/4100)) ([8abbb5d](https://github.com/apify/crawlee/commit/8abbb5d413085a05e3db97235ee3f803dac6e26c))
* **playwright:** wire browser options through AdaptivePlaywrightCrawler ([#4088](https://github.com/apify/crawlee/issues/4088)) ([6cc2420](https://github.com/apify/crawlee/commit/6cc242028e660832009c1bebdfef473dee856ad6)), closes [#4064](https://github.com/apify/crawlee/issues/4064)
* prefer ImpitHttpClient browser over session fingerprint ([#4262](https://github.com/apify/crawlee/issues/4262)) ([ea99e2f](https://github.com/apify/crawlee/commit/ea99e2fe433c54b55ebf07daaaf4d0175934f6e8)), closes [#4259](https://github.com/apify/crawlee/issues/4259)
* Prevent browser-based crawling mode in AdaptivePlaywrightCrawler from swallowing logs ([#3803](https://github.com/apify/crawlee/issues/3803)) ([50293fe](https://github.com/apify/crawlee/commit/50293fe57a73d288a7c14fd188573f98e050d998)), closes [#3447](https://github.com/apify/crawlee/issues/3447)
* prevent iframe expansion failures in `parseWithCheerio` ([#4442](https://github.com/apify/crawlee/issues/4442)) ([446c689](https://github.com/apify/crawlee/commit/446c6898fdcce155c20964c4ef98972d5ec87c0c)), closes [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590) [#4436](https://github.com/apify/crawlee/issues/4436)
* **puppeteer-crawler:** migrate cookie handling to browser-context API ([#3572](https://github.com/apify/crawlee/issues/3572)) ([0174b81](https://github.com/apify/crawlee/commit/0174b814eed5d7eef6a6d08b8db77f0e6340c69a)), closes [#3569](https://github.com/apify/crawlee/issues/3569)
* **puppeteer:** keep intercept override headers passed as a `Headers` instance ([#4351](https://github.com/apify/crawlee/issues/4351)) ([1be0209](https://github.com/apify/crawlee/commit/1be02096d5a50bf82352f6afa27b1edc79026305))
* read content encoding hints from `<meta>` tags ([#3780](https://github.com/apify/crawlee/issues/3780)) ([1dc8812](https://github.com/apify/crawlee/commit/1dc8812a4abd7f07c8a7e899cbbb08c2de971d13)), closes [#2317](https://github.com/apify/crawlee/issues/2317)
* Rectify inconsistencies in the StorageClient interface family ([#3800](https://github.com/apify/crawlee/issues/3800)) ([a57768b](https://github.com/apify/crawlee/commit/a57768bfad089c6310e368f32275bd076bb5b23c))
* rectify transformRequestFunction precedence rules ([#3372](https://github.com/apify/crawlee/issues/3372)) ([b663940](https://github.com/apify/crawlee/commit/b6639404d96b906010094d2cb5ebdd1e2ca08e0e))
* Remove mostly unused Request.userData.forefront field ([#4157](https://github.com/apify/crawlee/issues/4157)) ([761be27](https://github.com/apify/crawlee/commit/761be275c6ceb9c26f292d7939c9e9eccb88da91)), closes [#4139](https://github.com/apify/crawlee/issues/4139)
* remove noisy implicit configuration warning from service locator ([#3837](https://github.com/apify/crawlee/issues/3837)) ([ffd1dab](https://github.com/apify/crawlee/commit/ffd1dabaad99fe7899bb5fca6f326932a37ab0be)), closes [#3582](https://github.com/apify/crawlee/issues/3582)
* remove old system info implementation ([db404a1](https://github.com/apify/crawlee/commit/db404a1f0190016a2b6c62dae8d23e4446f700ac))
* replace a retired session in `SessionPool.addSession()` ([#4165](https://github.com/apify/crawlee/issues/4165)) ([a97a311](https://github.com/apify/crawlee/commit/a97a31133e7ff6eed1ad1279ac9d1d92d2e5b738)), closes [#4143](https://github.com/apify/crawlee/issues/4143)
* Reset consecutive http 429 count on crawl progress ([#4354](https://github.com/apify/crawlee/issues/4354)) ([ddd9491](https://github.com/apify/crawlee/commit/ddd9491bc1eb0a1155daa22730b83d8d7535a68e))
* Run extendContext before navigation hooks ([#3908](https://github.com/apify/crawlee/issues/3908)) ([aeee91d](https://github.com/apify/crawlee/commit/aeee91d608558bc2a5ebc6fe7eb518967222f0ac)), closes [#3420](https://github.com/apify/crawlee/issues/3420)
* **stagehand:** drop the unused `ignoreShadowRoots` and `ignoreIframes` options ([#4467](https://github.com/apify/crawlee/issues/4467)) ([de5f0b2](https://github.com/apify/crawlee/commit/de5f0b2b70fb1e8ab87b6de548b8aa6d512f703c)), closes [#4450](https://github.com/apify/crawlee/issues/4450)
* stop raising the global `EventEmitter.defaultMaxListeners` on import ([#4164](https://github.com/apify/crawlee/issues/4164)) ([8cb2eb6](https://github.com/apify/crawlee/commit/8cb2eb61a0356a96205c08e02ed49cadc97081e5)), closes [#3615](https://github.com/apify/crawlee/issues/3615)
* **templates:** depend on crawlee v4 and fix TypeScript 6 builds ([#4338](https://github.com/apify/crawlee/issues/4338)) ([a135a8b](https://github.com/apify/crawlee/commit/a135a8bc2a36ef815ba4bfb7587e9072ff103e39)), closes [#4315](https://github.com/apify/crawlee/issues/4315)
* Throw when proxyConfiguration and sessionPool are configured at once ([#4488](https://github.com/apify/crawlee/issues/4488)) ([8dcb2ac](https://github.com/apify/crawlee/commit/8dcb2ac7e6988b403c6c67e1bcc0ed6479e0a379))
* Track modifications to crawlingContext.request in adaptive crawler ([#4296](https://github.com/apify/crawlee/issues/4296)) ([6c336ab](https://github.com/apify/crawlee/commit/6c336ab5c827d2fe1407d26508d7a19c8a38b377))
* treat `CookieJar` write methods as potentially throwing ([#3426](https://github.com/apify/crawlee/issues/3426)) ([4738869](https://github.com/apify/crawlee/commit/473886915a4d88164dcb365d835ca7f5b3ab0806))
* use one enqueue strategy implementation for enqueueLinks, sitemaps and robots.txt ([#4345](https://github.com/apify/crawlee/issues/4345)) ([b98c573](https://github.com/apify/crawlee/commit/b98c573555318c3e233a9b5bec961b89385e4be7))
* **utils:** accept tel links with a one-digit country code, parameters or percent-encoding ([#4336](https://github.com/apify/crawlee/issues/4336)) ([69487ea](https://github.com/apify/crawlee/commit/69487eac918455882327fe22a0be18bc1b884623))
* **utils:** count a microdata property once when itemref reaches it again ([#4344](https://github.com/apify/crawlee/issues/4344)) ([cf98a4a](https://github.com/apify/crawlee/commit/cf98a4a3ce2dad56701bba0d7af1fbafac96b394))
* **utils:** decode downloadListOfUrls with every Node.js encoding ([#4418](https://github.com/apify/crawlee/issues/4418)) ([0e8556f](https://github.com/apify/crawlee/commit/0e8556f22ffea506e2a8f438e6105d44929207d3)), closes [#3306](https://github.com/apify/crawlee/issues/3306)
* **utils:** don't fetch a sitemap more than once in parseSitemap ([#4412](https://github.com/apify/crawlee/issues/4412)) ([93fdd49](https://github.com/apify/crawlee/commit/93fdd490d7d1f8e93c525ef9dbcc9a902f433a78))
* **utils:** drop query string and fragment from guessed sitemap urls ([#4132](https://github.com/apify/crawlee/issues/4132)) ([91291b2](https://github.com/apify/crawlee/commit/91291b2b443ee3663783788607d000476c58f7e4))
* **utils:** extract URLs with internationalized top-level domains ([#4380](https://github.com/apify/crawlee/issues/4380)) ([019689a](https://github.com/apify/crawlee/commit/019689a733ac12ead5ed349ca3182e70b1cb0d3d))
* **utils:** hash raw sitemap content once per source, not per url ([#4381](https://github.com/apify/crawlee/issues/4381)) ([d2d2ad5](https://github.com/apify/crawlee/commit/d2d2ad569afb639a773bfbe076e1bf80af57028a))
* **utils:** ignore microdata inside `<template>` elements ([#4400](https://github.com/apify/crawlee/issues/4400)) ([7416673](https://github.com/apify/crawlee/commit/74166737df053eff7ad064f39087455c3663d4ad)), closes [#4399](https://github.com/apify/crawlee/issues/4399)
* **utils:** keep sitemap URLs written as CDATA surrounded by whitespace ([#4250](https://github.com/apify/crawlee/issues/4250)) ([829fd57](https://github.com/apify/crawlee/commit/829fd5743355279c5ed0047a371ef55764866fdc)), closes [#2709](https://github.com/apify/crawlee/issues/2709)
* **utils:** keep sitemap.txt lines apart when a chunk ends on a line break ([#4329](https://github.com/apify/crawlee/issues/4329)) ([d01f814](https://github.com/apify/crawlee/commit/d01f814904a25deabed5c4072a63650eeb1c6123))
* **utils:** keep urls from the other sitemaps when one sitemap is malformed ([#4249](https://github.com/apify/crawlee/issues/4249)) ([9e6d897](https://github.com/apify/crawlee/commit/9e6d897a3e138784df54c2975209afb0a0d35fd5))
* **utils:** keep whitespace of elements nested in `<pre>` in htmlToText ([#4348](https://github.com/apify/crawlee/issues/4348)) ([b04cf00](https://github.com/apify/crawlee/commit/b04cf00cdb2aaff0aebc706a715e4faa57b1f99c))
* **utils:** leave iframe, noembed and noframes fallback text out of htmlToText ([#4435](https://github.com/apify/crawlee/issues/4435)) ([aeae028](https://github.com/apify/crawlee/commit/aeae0284cb4fa6725a4e76a236d984d3045425b4))
* **utils:** load SAX parser from CommonJS default export ([#4186](https://github.com/apify/crawlee/issues/4186)) ([5d55386](https://github.com/apify/crawlee/commit/5d55386965de74514f32808663050160b2205df2))
* **utils:** order microdata properties reached through itemref in tree order ([#4410](https://github.com/apify/crawlee/issues/4410)) ([16f5e26](https://github.com/apify/crawlee/commit/16f5e264c2ccbf2ff2a2ea36e2715806673e5828))
* **utils:** parse gzipped sitemaps with no inner file extension ([#4330](https://github.com/apify/crawlee/issues/4330)) ([3ecbb9a](https://github.com/apify/crawlee/commit/3ecbb9a842a74274e6cecd4a4c531034c73c8a50))
* **utils:** parse sitemaps whose elements use a namespace prefix ([#4393](https://github.com/apify/crawlee/issues/4393)) ([2587878](https://github.com/apify/crawlee/commit/258787857d0b36ca17bb19a2a9fd131b35b658ab))
* **utils:** read mailto links with a query or several recipients ([#4335](https://github.com/apify/crawlee/issues/4335)) ([b18c587](https://github.com/apify/crawlee/commit/b18c587f83d267bd5995c07043fcc7be02681500))
* **utils:** read sitemap values split by CDATA sections or comments ([#4434](https://github.com/apify/crawlee/issues/4434)) ([6aed6f2](https://github.com/apify/crawlee/commit/6aed6f204add3976d7471a3f61d8702a54fdba5e)), closes [#4250](https://github.com/apify/crawlee/issues/4250)
* **utils:** separate HTML5 block elements and table headers in htmlToText ([#4366](https://github.com/apify/crawlee/issues/4366)) ([589621f](https://github.com/apify/crawlee/commit/589621f0d33b99d30426cf7bd6c2dafa5a6f18f4))
* **utils:** skip `<template>` content in htmlToText ([#4399](https://github.com/apify/crawlee/issues/4399)) ([1ef2a93](https://github.com/apify/crawlee/commit/1ef2a93bc3ac9932c22035228eac9936a7b71d52))
* **utils:** treat a missing robots.txt (HTTP 404) as allow-all ([#4171](https://github.com/apify/crawlee/issues/4171)) ([f3fd764](https://github.com/apify/crawlee/commit/f3fd76482f2e2f1c983160fc79bf942c0ec4b694))
* When using FetchHttpClient, crash on requests with proxyUrl ([#4510](https://github.com/apify/crawlee/issues/4510)) ([ecee2b4](https://github.com/apify/crawlee/commit/ecee2b4e320b5a8d90ba6e16936b1d7ea758a56b)), closes [#4504](https://github.com/apify/crawlee/issues/4504)

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* **`session-pool`:** add `sessionReuseStrategy` option ([#3587](https://github.com/apify/crawlee/issues/3587)) ([9047dc2](https://github.com/apify/crawlee/commit/9047dc2890f56a7db8388fd89dd5c5e7883a11db))
* Accept custom extensions in the IStatistics interface ([#3982](https://github.com/apify/crawlee/issues/3982)) ([e00e8ce](https://github.com/apify/crawlee/commit/e00e8ce84fba55422e7314c95d561c4dd920f2ca)), closes [#3525](https://github.com/apify/crawlee/issues/3525)
* adaptive crawler result checks get request context, rejections feed the predictor ([#4272](https://github.com/apify/crawlee/issues/4272)) ([0289924](https://github.com/apify/crawlee/commit/02899241d570624a0ce0b77dbcb44b9d58a98ade)), closes [#4135](https://github.com/apify/crawlee/issues/4135)
* add `@crawlee/upgrade` package ([#4497](https://github.com/apify/crawlee/issues/4497)) ([467b17e](https://github.com/apify/crawlee/commit/467b17e4841d0425c915b6455e46606e9ba82c59))
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* add `initialConcurrency` crawler option ([#4067](https://github.com/apify/crawlee/issues/4067)) ([45565e2](https://github.com/apify/crawlee/commit/45565e276d5511be4232c0b2c9c667db26c6a54e)), closes [#4066](https://github.com/apify/crawlee/issues/4066)
* Add an afterCommit context helper ([#4110](https://github.com/apify/crawlee/issues/4110)) ([14bbc17](https://github.com/apify/crawlee/commit/14bbc172ee9941c416472ac6443bae03818de586)), closes [#4065](https://github.com/apify/crawlee/issues/4065)
* Add skipRequest context helper ([#4158](https://github.com/apify/crawlee/issues/4158)) ([69a2c07](https://github.com/apify/crawlee/commit/69a2c07cdf2d49ed75d1b27d3f6476b3f52f45f6))
* Add Symbol.asyncDispose to disposable services for DX ([#4032](https://github.com/apify/crawlee/issues/4032)) ([a7b2f1c](https://github.com/apify/crawlee/commit/a7b2f1c74b1d072ddf1a1576ca943e25cb98be35))
* add user data generics to browser navigation hooks ([#3970](https://github.com/apify/crawlee/issues/3970)) ([28e24b4](https://github.com/apify/crawlee/commit/28e24b4152ddac704f9bc9b253de25d3dbf838c8)), closes [#2063](https://github.com/apify/crawlee/issues/2063) [#2063](https://github.com/apify/crawlee/issues/2063)
* allow binding a Session instance to a Request ([#3518](https://github.com/apify/crawlee/issues/3518)) ([52bc273](https://github.com/apify/crawlee/commit/52bc273110c577b0822977a50c4532b9deb25b33)), closes [#3446](https://github.com/apify/crawlee/issues/3446)
* allow navigation hooks to override crawling context members ([#3672](https://github.com/apify/crawlee/issues/3672)) ([a54e308](https://github.com/apify/crawlee/commit/a54e3087f1fa7bb78723f2705511f0c8569bdf3e)), closes [#3660](https://github.com/apify/crawlee/issues/3660)
* **basic-crawler:** update request retry statistics in real-time ([#3773](https://github.com/apify/crawlee/issues/3773)) ([b0237d1](https://github.com/apify/crawlee/commit/b0237d1de4a8eaab1f2f97a11b75d73bb1cfc266))
* **basic:** pass onCleanup to extendContext callbacks ([#4293](https://github.com/apify/crawlee/issues/4293)) ([a85394e](https://github.com/apify/crawlee/commit/a85394e90740bc7b7768361c39eb8dae0e6a654e))
* **cli:** add an AI prompt for migrating to v4 ([#4226](https://github.com/apify/crawlee/issues/4226)) ([76945c6](https://github.com/apify/crawlee/commit/76945c6e71b1b02dc5e0937980334d56bc08a3f4)), closes [#4239](https://github.com/apify/crawlee/issues/4239) [#4244](https://github.com/apify/crawlee/issues/4244) [#4122](https://github.com/apify/crawlee/issues/4122) [#4239](https://github.com/apify/crawlee/issues/4239) [#4241](https://github.com/apify/crawlee/issues/4241) [#4240](https://github.com/apify/crawlee/issues/4240) [#4448](https://github.com/apify/crawlee/issues/4448) [#4454](https://github.com/apify/crawlee/issues/4454) [#4448](https://github.com/apify/crawlee/issues/4448) [#4449](https://github.com/apify/crawlee/issues/4449) [#4450](https://github.com/apify/crawlee/issues/4450) [#4451](https://github.com/apify/crawlee/issues/4451) [#4452](https://github.com/apify/crawlee/issues/4452) [#4453](https://github.com/apify/crawlee/issues/4453) [#4454](https://github.com/apify/crawlee/issues/4454)
* connect to remote browser services ([#3545](https://github.com/apify/crawlee/issues/3545)) ([01ab6bb](https://github.com/apify/crawlee/commit/01ab6bb3172be95829d5bd1748d4b7318d697ece)), closes [#1822](https://github.com/apify/crawlee/issues/1822)
* **core:** pass Request to onSkippedRequest ([#3992](https://github.com/apify/crawlee/issues/3992)) ([d26a7f6](https://github.com/apify/crawlee/commit/d26a7f64abb583ecc5473e2c5b6caf57dadd47d2)), closes [#3867](https://github.com/apify/crawlee/issues/3867) [#3801](https://github.com/apify/crawlee/issues/3801)
* custom `httpClient` implementation for `@crawlee/utils` and `Request` storages ([#3306](https://github.com/apify/crawlee/issues/3306)) ([b96749d](https://github.com/apify/crawlee/commit/b96749ddf2160045119b8b86a5913b6cc97a0c9b)), closes [#3030](https://github.com/apify/crawlee/issues/3030) [#3275](https://github.com/apify/crawlee/issues/3275)
* decouple log configuration from apifylog ([#3399](https://github.com/apify/crawlee/issues/3399)) ([b5bea97](https://github.com/apify/crawlee/commit/b5bea97a156b7a9d2df7fada40f7c7a4245e9e22))
* drop `gotOptions` params from the public interface ([#3300](https://github.com/apify/crawlee/issues/3300)) ([f57ff3d](https://github.com/apify/crawlee/commit/f57ff3dd2eb61546f0631fed0fd25ef5804151f0)), closes [#3275](https://github.com/apify/crawlee/issues/3275)
* drop `useSessionPool` option, make `SessionPool` required in all crawlers ([#3478](https://github.com/apify/crawlee/issues/3478)) ([2e1e450](https://github.com/apify/crawlee/commit/2e1e450d1cfc6c0708cab92373fcc1de2109cccd)), closes [#3280](https://github.com/apify/crawlee/issues/3280)
* drop the `closeCookieModals` helpers ([#4073](https://github.com/apify/crawlee/issues/4073)) ([0369fed](https://github.com/apify/crawlee/commit/0369fed44c4b72cc833044aa81deb96295d3be50)), closes [#3987](https://github.com/apify/crawlee/issues/3987)
* export `SessionPool` interface, minimize `ISession`, allow custom implementations ([#3644](https://github.com/apify/crawlee/issues/3644)) ([dcf8d6b](https://github.com/apify/crawlee/commit/dcf8d6bcb62fdb7a018f14209df6b39b0ec5ef18))
* Extend RecoverableState API to accommodate future adopters ([#4006](https://github.com/apify/crawlee/issues/4006)) ([0d88042](https://github.com/apify/crawlee/commit/0d880420c7b18fa3578b9e4c3c8edd5be0408c08)), closes [#3984](https://github.com/apify/crawlee/issues/3984)
* extend the request lock from `extendTimeout` ([#4041](https://github.com/apify/crawlee/issues/4041)) ([1b31982](https://github.com/apify/crawlee/commit/1b31982541e4cf02e07457812e40accc261dc4f5))
* Finalize AdaptivePlaywrightCrawler ([#3907](https://github.com/apify/crawlee/issues/3907)) ([2b07f02](https://github.com/apify/crawlee/commit/2b07f0296a0a3f04d44598516e616ca93c1b11f9)), closes [#2798](https://github.com/apify/crawlee/issues/2798)
* **fs-storage:** adopt out-of-band key-value files as regular records ([#4128](https://github.com/apify/crawlee/issues/4128)) ([ecc6ea7](https://github.com/apify/crawlee/commit/ecc6ea78551036639f987c4dd1a40f0fd2ea0e88))
* Fully-fledged support for custom (de)serializers in RecoverableState ([#4131](https://github.com/apify/crawlee/issues/4131)) ([d9c5722](https://github.com/apify/crawlee/commit/d9c57223413b38394ff5a4427091d70db9fb7636))
* **http:** add an ignoreTlsErrors option to FileDownload ([#4362](https://github.com/apify/crawlee/issues/4362)) ([1fa8d39](https://github.com/apify/crawlee/commit/1fa8d39dcd8b5974ee0986780141f6e12d3e7a99)), closes [#4240](https://github.com/apify/crawlee/issues/4240)
* **http:** add DomCrawler with a pluggable DOM parser ([#4104](https://github.com/apify/crawlee/issues/4104)) ([3f6f7bb](https://github.com/apify/crawlee/commit/3f6f7bb94228b2214b0acca29446169d8f0d835b)), closes [#3072](https://github.com/apify/crawlee/issues/3072)
* implement per-domain request throttling (ThrottlingRequestManager) ([#3741](https://github.com/apify/crawlee/issues/3741)) ([7bca635](https://github.com/apify/crawlee/commit/7bca6357956567bd632d9620c6caab462c3f43cd))
* Implement storage aliases ([#3636](https://github.com/apify/crawlee/issues/3636)) ([7edc793](https://github.com/apify/crawlee/commit/7edc79397ccf48e5077615996189ac872660a2f2)), closes [#3074](https://github.com/apify/crawlee/issues/3074)
* Improve sameDomainDelaySecs implementation via ThrottlingRequestManager ([#4017](https://github.com/apify/crawlee/issues/4017)) ([d50177c](https://github.com/apify/crawlee/commit/d50177c0142ba3b74c36a245ba3a721c4880486b)), closes [#3997](https://github.com/apify/crawlee/issues/3997) [#3148](https://github.com/apify/crawlee/issues/3148)
* infer router route map on the crawler & type request inputs ([#3748](https://github.com/apify/crawlee/issues/3748)) ([2070c10](https://github.com/apify/crawlee/commit/2070c102f7b103b0d77970b1955792ee1df4c103)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3851](https://github.com/apify/crawlee/issues/3851) [#3082](https://github.com/apify/crawlee/issues/3082)
* instrumentation based opentelemetry collection ([#3361](https://github.com/apify/crawlee/issues/3361)) ([3a2c288](https://github.com/apify/crawlee/commit/3a2c28835eace21d42bc8cc90d2fcb3e730da801)), closes [#2955](https://github.com/apify/crawlee/issues/2955)
* lazy-initialize `SessionPool`, drop `SessionPool.open()` ([#3513](https://github.com/apify/crawlee/issues/3513)) ([a23e79b](https://github.com/apify/crawlee/commit/a23e79bc2eddc4a987f4e3cd898952adc6357287)), closes [#3499](https://github.com/apify/crawlee/issues/3499)
* make `cheerio` and `proxy-chain` imports dynamic ([#3836](https://github.com/apify/crawlee/issues/3836)) ([fcca6fe](https://github.com/apify/crawlee/commit/fcca6fee894b92735242a817d07126c2842dae79))
* make `impit` the default HTTP client ([#3767](https://github.com/apify/crawlee/issues/3767)) ([a63239a](https://github.com/apify/crawlee/commit/a63239aaa85dce20bd4ec0441b0e6e5bc73e553a))
* move autoscaling helpers to `@crawlee/core` ([#3835](https://github.com/apify/crawlee/issues/3835)) ([e614738](https://github.com/apify/crawlee/commit/e614738e6544e2efdbcb86a434928b8cc19b7585))
* Parallel sitemap discovery ([#3571](https://github.com/apify/crawlee/issues/3571)) ([9b310c7](https://github.com/apify/crawlee/commit/9b310c77d23ab01bc56f3c28351612529d82da21))
* Pass task identifiers from AutoscaledPool to IConcurrencySystem ([#4130](https://github.com/apify/crawlee/issues/4130)) ([7eb0881](https://github.com/apify/crawlee/commit/7eb08812271e334a5edb0fd0e941688d1e4cc6dd))
* redesign `Configuration` class for v4 ([#3484](https://github.com/apify/crawlee/issues/3484)) ([7b60610](https://github.com/apify/crawlee/commit/7b60610f30fb41475e85c4b0fc54f94c86d85819)), closes [#3080](https://github.com/apify/crawlee/issues/3080)
* redesign request timeouts and allow per-route overrides ([#3860](https://github.com/apify/crawlee/issues/3860)) ([f01b620](https://github.com/apify/crawlee/commit/f01b6203525552a49d12e6fe3d9d5eeb6a2e8a38)), closes [#2951](https://github.com/apify/crawlee/issues/2951) [#1485](https://github.com/apify/crawlee/issues/1485) [apify/apify-shared-js#669](https://github.com/apify/apify-shared-js/issues/669) [#1485](https://github.com/apify/crawlee/issues/1485) [#2951](https://github.com/apify/crawlee/issues/2951)
* remove `@crawlee/jsdom` and `@crawlee/linkedom` from the monorepo ([#4119](https://github.com/apify/crawlee/issues/4119)) ([bc11f33](https://github.com/apify/crawlee/commit/bc11f33e719582257cf3f997edce47f29967b033)), closes [#4113](https://github.com/apify/crawlee/issues/4113)
* rename `persistCookiesPerSession` to `saveResponseCookies`, various fixes ([#3606](https://github.com/apify/crawlee/issues/3606)) ([337b54a](https://github.com/apify/crawlee/commit/337b54a75741a1b3974d269509c8311fb13ee6be))
* rename KVS objects from `SDK_` to `CRAWLEE_` ([#3783](https://github.com/apify/crawlee/issues/3783)) ([8af187d](https://github.com/apify/crawlee/commit/8af187d240f70b895ffd06332ac9921ee765a202))
* replace `got`-specific `HttpRequest` with native `Request` interfaces ([#3295](https://github.com/apify/crawlee/issues/3295)) ([55b4983](https://github.com/apify/crawlee/commit/55b4983cff9f68b5b76a70b4ce0906c179a6e064)), closes [#3275](https://github.com/apify/crawlee/issues/3275) [#3071](https://github.com/apify/crawlee/issues/3071)
* reuse `Sessions` correctly in `BasicCrawler` ([#3605](https://github.com/apify/crawlee/issues/3605)) ([1cf1060](https://github.com/apify/crawlee/commit/1cf10603de1457625bf6127a98bd75a2af02e850))
* share `SessionPool` instance between crawlers ([#3499](https://github.com/apify/crawlee/issues/3499)) ([cb1b984](https://github.com/apify/crawlee/commit/cb1b9848b68b9eef7e681b4cdce43f444879cec9)), closes [#3445](https://github.com/apify/crawlee/issues/3445)
* simplify `enqueueLinks` interface ([#3533](https://github.com/apify/crawlee/issues/3533)) ([3adf3ae](https://github.com/apify/crawlee/commit/3adf3ae4f1d6d3c0447ec8728ccb75fd27e2ea1b)), closes [#3409](https://github.com/apify/crawlee/issues/3409)
* split `enqueueLinks` into `extractLinks` + `addRequests` ([#4010](https://github.com/apify/crawlee/issues/4010)) ([6bcd06e](https://github.com/apify/crawlee/commit/6bcd06e66845a1db9efde9cc107b29b6916a1056)), closes [#3081](https://github.com/apify/crawlee/issues/3081)
* store `ProxyInfo` inside `Session` instances ([#3199](https://github.com/apify/crawlee/issues/3199)) ([14ed530](https://github.com/apify/crawlee/commit/14ed530b3cec246116620780a9e48316a458dc37)), closes [#3198](https://github.com/apify/crawlee/issues/3198)
* store browser / HTTP client fingerprint in Session ([#3646](https://github.com/apify/crawlee/issues/3646)) ([342dd44](https://github.com/apify/crawlee/commit/342dd44b024af364f5c440b74dad2705339337c9)), closes [#3628](https://github.com/apify/crawlee/issues/3628)
* Transactional storage access ([#3953](https://github.com/apify/crawlee/issues/3953)) ([bb6fc1d](https://github.com/apify/crawlee/commit/bb6fc1d2c6332e3529248e1be9e9392377072cce)), closes [#3796](https://github.com/apify/crawlee/issues/3796)
* unify extended unique key format with Python, add `alwaysEnqueue` ([#3840](https://github.com/apify/crawlee/issues/3840)) ([8eab134](https://github.com/apify/crawlee/commit/8eab134d92a1571f309128c8a7e50bbd16994232)), closes [#3221](https://github.com/apify/crawlee/issues/3221)
* unify querySelectorAll/querySelectorOne across crawlers ([#4271](https://github.com/apify/crawlee/issues/4271)) ([eaec7ae](https://github.com/apify/crawlee/commit/eaec7ae0b284b7920a581d13bc7f041d89fa9d1b))
* use crawler id for `Statistics` and non-default `RequestQueue`s ([#3834](https://github.com/apify/crawlee/issues/3834)) ([bf20a15](https://github.com/apify/crawlee/commit/bf20a152d7f403c4eb16f297ba490bdadc724db1)), closes [#3714](https://github.com/apify/crawlee/issues/3714)
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163)) ([32caa0c](https://github.com/apify/crawlee/commit/32caa0cc9a64f3a5d0f4b3911d91e61bc69aaac4))
* **utils:** add `extractMicrodata` helper ([#3233](https://github.com/apify/crawlee/issues/3233)) ([a6961b2](https://github.com/apify/crawlee/commit/a6961b21779e5659aecd5b73bbbdee71810c4e05)), closes [#276](https://github.com/apify/crawlee/issues/276)
* **utils:** split exports into public and /internal entry points ([#3991](https://github.com/apify/crawlee/issues/3991)) ([6a94b86](https://github.com/apify/crawlee/commit/6a94b86a38bd15a06d3f894b65a5df2ae5206bfa)), closes [#3079](https://github.com/apify/crawlee/issues/3079)

### Performance Improvements

* **core:** compile the per-request zod schemas ([#4123](https://github.com/apify/crawlee/issues/4123)) ([8c8ac17](https://github.com/apify/crawlee/commit/8c8ac17d2b5d9e9f0608b61331eff1755ecbaaa1))
* **http-client:** lazy-load tough-cookie ([#4007](https://github.com/apify/crawlee/issues/4007)) ([ea5b8c2](https://github.com/apify/crawlee/commit/ea5b8c22df349633c4d513afb182d1f23e8eab90))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114)) ([6864be3](https://github.com/apify/crawlee/commit/6864be3a848206c2425aa869024f7e3b4362ffde))
* lazy-load `cheerio` in `playwright`/`puppeteer` `parseWithCheerio` ([#3968](https://github.com/apify/crawlee/issues/3968)) ([cdab1b1](https://github.com/apify/crawlee/commit/cdab1b175c95004ff8fcb0a3b67dccc767d145c1)), closes [#3836](https://github.com/apify/crawlee/issues/3836) [#3549](https://github.com/apify/crawlee/issues/3549)
* lazy-load `file-type` and `csv-stringify` ([#3989](https://github.com/apify/crawlee/issues/3989)) ([60c4b55](https://github.com/apify/crawlee/commit/60c4b55491ad634724f804819b9d1b22f70cf154)), closes [#3549](https://github.com/apify/crawlee/issues/3549)
* **tests:** Improve local unit test performance ([#4112](https://github.com/apify/crawlee/issues/4112)) ([ae1283c](https://github.com/apify/crawlee/commit/ae1283cc7019b1255ab7304285096a0ac3a20085))
* **utils:** lazily import sax ([#4001](https://github.com/apify/crawlee/issues/4001)) ([e09444c](https://github.com/apify/crawlee/commit/e09444c88f8a4fcc4218c6bb29a8ad654b1a8ee0)), closes [#3549](https://github.com/apify/crawlee/issues/3549)
* **utils:** make htmlToText linear in the number of nodes ([#4322](https://github.com/apify/crawlee/issues/4322)) ([4030aa9](https://github.com/apify/crawlee/commit/4030aa95239ba5b8fd8de5e00fc9e4cb4a2a575f))

### BREAKING CHANGES

* `additionalBlockedStatusCodes` parameter of `Session.retireOnBlockedStatusCodes` method is removed. Use the `blockedStatusCodes` crawler option instead.
* Accept a pre-configured Statistics instance in crawlers instead of an option bag ([#3966](https://github.com/apify/crawlee/issues/3966))
* Add checkReadiness() and recordPacingSignal() to IRequestManager to fix leaky abstraction of ThrottlingRequestManager ([#4061](https://github.com/apify/crawlee/issues/4061))
* Align `DatasetClient` and `KeyValueStoreClient` interfaces with their Python counterparts ([#3627](https://github.com/apify/crawlee/issues/3627))
* Align `RequestQueueClient` interface with its Python counterpart ([#3729](https://github.com/apify/crawlee/issues/3729))
* Centralize KVS value semantics in @crawlee/core ([#3774](https://github.com/apify/crawlee/issues/3774))
* Consolidate request manager timeouts and retries ([#4509](https://github.com/apify/crawlee/issues/4509))
* Continue public API minimization ([#4036](https://github.com/apify/crawlee/issues/4036))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Dissolve @crawlee/memory-storage into @crawlee/core ([#3802](https://github.com/apify/crawlee/issues/3802))
* Don't empty the request queue between run() calls ([#4056](https://github.com/apify/crawlee/issues/4056))
* drop the unused `request` option from `ProxyConfiguration` ([#4153](https://github.com/apify/crawlee/issues/4153))
* Extract service management from Configuration into ServiceLocator class ([#3325](https://github.com/apify/crawlee/issues/3325))
* Finalize transition to IRequestManager and IRequestLoader ([#3719](https://github.com/apify/crawlee/issues/3719))
* give each crawler without an `id` its own `useState()` state ([#4508](https://github.com/apify/crawlee/issues/4508))
* import only cheerio/slim in cheerio/http crawlers and utils ([#4114](https://github.com/apify/crawlee/issues/4114))
* Improve statistics-related naming ([#4109](https://github.com/apify/crawlee/issues/4109))
* Introduce IBrowserPool interface and utilize it in BrowserCrawler ([#3669](https://github.com/apify/crawlee/issues/3669))
* Introduce the `ContextPipeline` abstraction ([#3119](https://github.com/apify/crawlee/issues/3119))
* **core:** keep a single `EventManager` per process ([#4482](https://github.com/apify/crawlee/issues/4482))
* keep crawler vocabulary out of @crawlee/core's Request ([#4148](https://github.com/apify/crawlee/issues/4148))
* Make AutoscaledPool internal ([#3947](https://github.com/apify/crawlee/issues/3947))
* move input handling to the Apify SDK ([#4155](https://github.com/apify/crawlee/issues/4155))
* Move status message handling from StorageClient to the event system ([#3818](https://github.com/apify/crawlee/issues/3818))
* **fs-storage:** only probe bare INPUT and INPUT.json for run input ([#4120](https://github.com/apify/crawlee/issues/4120))
* Overhaul the StorageClient interface ([#3570](https://github.com/apify/crawlee/issues/3570))
* **core:** persist RequestList and SessionPool state through RecoverableState ([#4068](https://github.com/apify/crawlee/issues/4068))
* Privatize unintentionally exposed internals ([#3893](https://github.com/apify/crawlee/issues/3893))
* remove `@crawlee/jsdom` and `@crawlee/linkedom` from the monorepo ([#4119](https://github.com/apify/crawlee/issues/4119))
* remove `tieredProxyUrls` support ([#3599](https://github.com/apify/crawlee/issues/3599))
* Remove mostly unused Request.userData.forefront field ([#4157](https://github.com/apify/crawlee/issues/4157))
* remove persistState from IRequestLoader interface ([#4042](https://github.com/apify/crawlee/issues/4042))
* remove the `EventEmitter` interface from `SessionPool` ([#3643](https://github.com/apify/crawlee/issues/3643))
* remove the Google Sheets URL rewrite from `downloadListOfUrls` ([#4377](https://github.com/apify/crawlee/issues/4377))
* Remove unnecessary parameters to storage frontend constructors ([#3880](https://github.com/apify/crawlee/issues/3880))
* remove unused exports from `@crawlee/utils` ([#3929](https://github.com/apify/crawlee/issues/3929))
* Rename `StorageClient` to `StorageBackend` ([#3825](https://github.com/apify/crawlee/issues/3825))
* Rename BasicCrawler.stats to statistics ([#4028](https://github.com/apify/crawlee/issues/4028))
* rename internal key-value store records ([#4487](https://github.com/apify/crawlee/issues/4487))
* Rename StorageManager to StorageInstanceManager and use it to centralize storage instance caching ([#3584](https://github.com/apify/crawlee/issues/3584))
* replace `browserPoolOptions` with browser pool factories ([#4026](https://github.com/apify/crawlee/issues/4026))
* Rewrite the FilesystemStorageClient to use apify/crawlee-storage ([#3762](https://github.com/apify/crawlee/issues/3762))
* Split MemoryStorage into FileSystemStorageClient and MemoryStorageClient ([#3740](https://github.com/apify/crawlee/issues/3740))
* Split off ConcurrencySystem from AutoscaledPool ([#3917](https://github.com/apify/crawlee/issues/3917))
* stop raising the global `EventEmitter.defaultMaxListeners` on import ([#4164](https://github.com/apify/crawlee/issues/4164))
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
* **http:** verify TLS certificates by default ([#4317](https://github.com/apify/crawlee/issues/4317))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

### Bug Fixes

* **basic:** `requestManager` validation ([#4501](https://github.com/apify/crawlee/issues/4501)) ([690caf4](https://github.com/apify/crawlee/commit/690caf4f6dbb90f318893e9d0088ed197522ea21)), closes [#4500](https://github.com/apify/crawlee/issues/4500)
* **browser-pool:** bind the local proxy server to the loopback interface ([#4443](https://github.com/apify/crawlee/issues/4443)) ([dbc0150](https://github.com/apify/crawlee/commit/dbc0150cb66505e9d21be46c28927e8665ae23d4)), closes [#4441](https://github.com/apify/crawlee/issues/4441)
* **core:** preserve request error messages without stacks ([#4360](https://github.com/apify/crawlee/issues/4360)) ([e097a2d](https://github.com/apify/crawlee/commit/e097a2d13e0af5b9fcca4b5d58fe3bc1f35b01b2)), closes [#4087](https://github.com/apify/crawlee/issues/4087)
* expand shadow roots without modifying the page ([#4437](https://github.com/apify/crawlee/issues/4437)) ([51609f7](https://github.com/apify/crawlee/commit/51609f759a82c1b3a056a0d961938c858c4af386)), closes [#4436](https://github.com/apify/crawlee/issues/4436)
* **http:** release the connection when a post-navigation hook fails ([#4529](https://github.com/apify/crawlee/issues/4529)) ([51bff41](https://github.com/apify/crawlee/commit/51bff415cc9be0771035e2aef4dd4589df380c4a)), closes [#4528](https://github.com/apify/crawlee/issues/4528)
* **memory-storage:** restore request queue counts from request files on restart ([#4303](https://github.com/apify/crawlee/issues/4303)) ([fbff930](https://github.com/apify/crawlee/commit/fbff9303da31c81fbeddba90cded56b57193add1)), closes [#2465](https://github.com/apify/crawlee/issues/2465)
* prevent iframe expansion failures in `parseWithCheerio` ([#4444](https://github.com/apify/crawlee/issues/4444)) ([ce6be81](https://github.com/apify/crawlee/commit/ce6be81bebdcb3f54be3808e408a89121c6b077d)), closes [#4442](https://github.com/apify/crawlee/issues/4442) [apify/crawlee#3590](https://github.com/apify/crawlee/issues/3590)
* **templates:** load v3 templates from the maintenance branch ([#4331](https://github.com/apify/crawlee/issues/4331)) ([0ef9a23](https://github.com/apify/crawlee/commit/0ef9a23575710251d5b5b8e8917a33b41f8a3456))
* **utils:** hash raw sitemap content once per source, not per url ([#4382](https://github.com/apify/crawlee/issues/4382)) ([4b14318](https://github.com/apify/crawlee/commit/4b143183cc62305f209e9c45ee3aad45a224c907)), closes [#4381](https://github.com/apify/crawlee/issues/4381)

### Features

* **cli:** add `upgrade` command that hands over to `@crawlee/upgrade` ([#4496](https://github.com/apify/crawlee/issues/4496)) ([434b20c](https://github.com/apify/crawlee/commit/434b20c093a5ab9f09ad4cf5506e36b2354c05b0)), closes [#4497](https://github.com/apify/crawlee/issues/4497)


## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

### Bug Fixes

* **browser-pool:** survive a page.close() that never settles ([#4108](https://github.com/apify/crawlee/issues/4108)) ([31678af](https://github.com/apify/crawlee/commit/31678afd376aae0994eec2293577ec7e66af65e9)), closes [#1829](https://github.com/apify/crawlee/issues/1829)
* **core:** notify() no longer leaks a timed-out task's context into the pool loop ([#4096](https://github.com/apify/crawlee/issues/4096)) ([c7ee7e3](https://github.com/apify/crawlee/commit/c7ee7e315c8a7429e7bad8409913182975cef89c)), closes [#4081](https://github.com/apify/crawlee/issues/4081)


## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

### Bug Fixes

* **core:** do not purge storages that are already in use ([#3988](https://github.com/apify/crawlee/issues/3988)) ([8e8c75b](https://github.com/apify/crawlee/commit/8e8c75beaa6dcb5c7fe671fbc8fad430fd7af516)), closes [#3156](https://github.com/apify/crawlee/issues/3156)
* **playwright:** update handleCloudflareChallenge for new Cloudflare challenge markup ([#4019](https://github.com/apify/crawlee/issues/4019)) ([379f629](https://github.com/apify/crawlee/commit/379f629b657c5457fa8cc0333df43b0d83d67464)), closes [#3717](https://github.com/apify/crawlee/issues/3717) [#3717](https://github.com/apify/crawlee/issues/3717)
* respect `maxCrawlDepth` in `JSDOM/LinkeDOM` context `enqueueLinks` ([#4021](https://github.com/apify/crawlee/issues/4021)) ([4d34aea](https://github.com/apify/crawlee/commit/4d34aeab6d78d1bd0bbe27418daf621f28a3524c)), closes [#3927](https://github.com/apify/crawlee/issues/3927) [#4020](https://github.com/apify/crawlee/issues/4020)


# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

### Bug Fixes

* allow any `clickOptions` in `enqueueLinksByClickingElements` ([#3823](https://github.com/apify/crawlee/issues/3823)) ([abcbfb1](https://github.com/apify/crawlee/commit/abcbfb158ab3edbb9e7e4c5c6f1d937dea9bb4dd))
* avoid duplicate final crawler persistence ([#3866](https://github.com/apify/crawlee/issues/3866)) ([79dd6c4](https://github.com/apify/crawlee/commit/79dd6c41eff144914ddb7fa6e04a65e9b8b762e0)), closes [#3167](https://github.com/apify/crawlee/issues/3167)
* **basic-crawler:** declare `@apify/datastructures` as a dependency ([#3815](https://github.com/apify/crawlee/issues/3815)) ([4e9d227](https://github.com/apify/crawlee/commit/4e9d227d7711f10662800d4079c4f958368bc063))
* **core:** avoid re-submitting already-enqueued requests in addRequestsBatched ([#3843](https://github.com/apify/crawlee/issues/3843)) ([704c269](https://github.com/apify/crawlee/commit/704c269806503d36ad2c629a63f3a4944109930c)), closes [#2456](https://github.com/apify/crawlee/issues/2456) [#2456](https://github.com/apify/crawlee/issues/2456) [#2456](https://github.com/apify/crawlee/issues/2456) [#3120](https://github.com/apify/crawlee/issues/3120)
* **core:** cap retries for unprocessed requests in addRequestsBatched ([#3765](https://github.com/apify/crawlee/issues/3765)) ([b3170a6](https://github.com/apify/crawlee/commit/b3170a60c5c0dbb53f4078555df7551cd0b77967)), closes [#3764](https://github.com/apify/crawlee/issues/3764)
* **core:** clear `AutoscaledPool.pause()` polling interval on timeout ([#3847](https://github.com/apify/crawlee/issues/3847)) ([42b8914](https://github.com/apify/crawlee/commit/42b89146a372b639eaaf50fbda9ff16b026b3344))
* **core:** ignore explicitly undefined baseUrl in enqueueLinks helpers ([#3924](https://github.com/apify/crawlee/issues/3924)) ([a58a9c1](https://github.com/apify/crawlee/commit/a58a9c1417c34c2a45a10f3855c4bee721a480ae))
* **core:** keep crawler enqueue limits when options carry explicit undefined ([#3927](https://github.com/apify/crawlee/issues/3927)) ([5f1b0ab](https://github.com/apify/crawlee/commit/5f1b0ab480f297100d2db70f646825b92f70f21a)), closes [#3924](https://github.com/apify/crawlee/issues/3924) [#3924](https://github.com/apify/crawlee/issues/3924)
* **core:** keep same-domain filtering after an off-domain redirect ([#3923](https://github.com/apify/crawlee/issues/3923)) ([9b312ef](https://github.com/apify/crawlee/commit/9b312efd14d607437f6a3865eea8bb67ba4cf05c)), closes [#3921](https://github.com/apify/crawlee/issues/3921)
* **core:** remove `RequestList` persist state listener on `teardown` ([#3846](https://github.com/apify/crawlee/issues/3846)) ([63394ee](https://github.com/apify/crawlee/commit/63394ee4bca950db1ee1678d3ea2b95ce45f95c5))
* **core:** skip malformed cookie fragments in mergeCookies ([#3822](https://github.com/apify/crawlee/issues/3822)) ([b3c3ef2](https://github.com/apify/crawlee/commit/b3c3ef2cab175ec0af4e5777bc6d0979b5e71d40))
* **core:** unblock backpressured sitemap load on persistState ([#3863](https://github.com/apify/crawlee/issues/3863)) ([0b31a8b](https://github.com/apify/crawlee/commit/0b31a8b57cdeee4cead83db6c48febf48b988f6f))
* declare missing dependencies ([#3817](https://github.com/apify/crawlee/issues/3817)) ([5a9a661](https://github.com/apify/crawlee/commit/5a9a661401a3aa895738c79a8310d9cc18e28826))
* filter sitemap-derived URLs by enqueue strategy ([#3797](https://github.com/apify/crawlee/issues/3797)) ([9dc3160](https://github.com/apify/crawlee/commit/9dc3160e6b83c549c29c188b7a88fdc8a612be62))
* **impit-client:** honor redirect handler for session cookie parity ([#3938](https://github.com/apify/crawlee/issues/3938)) ([9371301](https://github.com/apify/crawlee/commit/9371301b21f733a5b5f5c2a092512ec34f511843))
* make crawler terminal status message reliably delivered ([#3733](https://github.com/apify/crawlee/issues/3733)) ([7aed264](https://github.com/apify/crawlee/commit/7aed264f1cd9e993ffab93e314e9c7318b30d43d))
* **memory-storage:** don't increment `handledRequestCount` when updating a handled request ([#3827](https://github.com/apify/crawlee/issues/3827)) ([4739d48](https://github.com/apify/crawlee/commit/4739d4886e3c52f90814b9e5342c4ec2cbaa7587))
* **memory-storage:** prevent storage names from escaping the storage directory ([#3715](https://github.com/apify/crawlee/issues/3715)) ([a04c297](https://github.com/apify/crawlee/commit/a04c29766e3165534a5789d59a3a7bef5a8f5b5a))
* **memory-storage:** use platform basename in key-value store warning ([#3864](https://github.com/apify/crawlee/issues/3864)) ([dcefe01](https://github.com/apify/crawlee/commit/dcefe0196d0ba9bd89770e0a9ff5503295dc274b))
* **playwright,puppeteer:** only intercept requests for non-GET methods or payloads ([#3819](https://github.com/apify/crawlee/issues/3819)) ([1942f1e](https://github.com/apify/crawlee/commit/1942f1ec827cb69953a95abae2086400498b32d8))
* **playwright:** silence transient errors in `enqueueLinksByClickingElements` ([#3732](https://github.com/apify/crawlee/issues/3732)) ([7b98cc3](https://github.com/apify/crawlee/commit/7b98cc350f8ef7bd56bda309b5aff5664dd6fed5)), closes [#3216](https://github.com/apify/crawlee/issues/3216)
* read properties directly from `GotScrapingHttpClient` response ([#3807](https://github.com/apify/crawlee/issues/3807)) ([c673c8d](https://github.com/apify/crawlee/commit/c673c8d7771a43640e7714e929a95df0404ceed2))
* respect falsy transformRequestFunction return in context enqueueLinks ([#3925](https://github.com/apify/crawlee/issues/3925)) ([6cb4fc3](https://github.com/apify/crawlee/commit/6cb4fc392f43e7ad42d56114372eb8ad79aeff74)), closes [#3920](https://github.com/apify/crawlee/issues/3920)
* **sitemap:** recognize sitemap_index as a valid input sitemap url ([#3909](https://github.com/apify/crawlee/issues/3909)) ([eacab5e](https://github.com/apify/crawlee/commit/eacab5e155aeb5dca62cd0c03ef3553be65dd32b))
* **stagehand:** wait for Stagehand to register a page before using it ([#3865](https://github.com/apify/crawlee/issues/3865)) ([238214f](https://github.com/apify/crawlee/commit/238214f9e1586d63837c0b2c7b0a2cfc9a945ae4))
* update handleCloudflareChallenge for new Cloudflare challenge markup ([#3717](https://github.com/apify/crawlee/issues/3717)) ([5baa8bd](https://github.com/apify/crawlee/commit/5baa8bdd7baba927871ed20859405e14312297b6)), closes [#3629](https://github.com/apify/crawlee/issues/3629) [apify/camoufox-js#283](https://github.com/apify/camoufox-js/issues/283) [#3629](https://github.com/apify/crawlee/issues/3629)
* **utils:** advance the CPU tick baseline in systemInfoV2 getCurrentCpuTicks ([#3824](https://github.com/apify/crawlee/issues/3824)) ([bb23800](https://github.com/apify/crawlee/commit/bb238007e34009371807742ba11ecbb9974887b3))
* **utils:** allow apostrophes and asterisks in extracted URLs ([#3790](https://github.com/apify/crawlee/issues/3790)) ([e9baffd](https://github.com/apify/crawlee/commit/e9baffd78ec42079d5c9a8a6e62d43a594ae42c8)), closes [#2755](https://github.com/apify/crawlee/issues/2755)
* **utils:** prevent ReDoS in social email regex ([#3845](https://github.com/apify/crawlee/issues/3845)) ([d6a2b39](https://github.com/apify/crawlee/commit/d6a2b39252c0f00290e75a73def057fd39625525))
* **utils:** prevent sitemap metadata leak across url without loc ([#3795](https://github.com/apify/crawlee/issues/3795)) ([895ed62](https://github.com/apify/crawlee/commit/895ed6264d7eadc5306b92303aeb99bff41cb286))
* **utils:** use article:* selectors for article Open Graph properties ([#3789](https://github.com/apify/crawlee/issues/3789)) ([b660506](https://github.com/apify/crawlee/commit/b6605065fc4d7b692bcdac3ee2004042e8de7457))

### Features

* **core:** infer default-route handler userData from its schema ([#3919](https://github.com/apify/crawlee/issues/3919)) ([37d0ccb](https://github.com/apify/crawlee/commit/37d0ccbb2199bc05620bf4e359b0769bf6f1e05e))
* **impit-client:** add `cacheClients` option to disable `Impit` client reuse ([#3771](https://github.com/apify/crawlee/issues/3771)) ([af9cb8c](https://github.com/apify/crawlee/commit/af9cb8c68c8299e39fd2c40c3ff411e35d8a03f3)), closes [#3769](https://github.com/apify/crawlee/issues/3769) [#3769](https://github.com/apify/crawlee/issues/3769)
* opt-in schema validation of request userData per router label ([#3851](https://github.com/apify/crawlee/issues/3851)) ([c7347f9](https://github.com/apify/crawlee/commit/c7347f94f72980b7c424fb4fc7dc8f990f360d70)), closes [#3747](https://github.com/apify/crawlee/issues/3747) [#3748](https://github.com/apify/crawlee/issues/3748) [#3747](https://github.com/apify/crawlee/issues/3747) [#3082](https://github.com/apify/crawlee/issues/3082)
* support `puppeteer@25` ([#3869](https://github.com/apify/crawlee/issues/3869)) ([1430062](https://github.com/apify/crawlee/commit/1430062c2ba49c32ecb4cd4a14edd2d9a71c7ac3)), closes [#3772](https://github.com/apify/crawlee/issues/3772)
* type-safe router labels via per-label userData map ([#3747](https://github.com/apify/crawlee/issues/3747)) ([1124aca](https://github.com/apify/crawlee/commit/1124aca3c5eb527c097decd7263a6816c411369e)), closes [#3082](https://github.com/apify/crawlee/issues/3082)

### Performance Improvements

* **core:** improve `RequestList` initialization speed on large arrays ([#3754](https://github.com/apify/crawlee/issues/3754)) ([c451c13](https://github.com/apify/crawlee/commit/c451c13a9c9b5c884ce70e0d1257e15597fcb10b)), closes [#3750](https://github.com/apify/crawlee/issues/3750)


# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)


### Bug Fixes

* add network timeouts to discoverValidSitemaps to prevent indefinite hangs ([#3429](https://github.com/apify/crawlee/issues/3429)) ([ee90835](https://github.com/apify/crawlee/commit/ee90835d2cbbea55815f6e417450b8c3d6b140ce))
* bind `Browser.pages()` correctly in `PuppeteerPlugin` ([#3439](https://github.com/apify/crawlee/issues/3439)) ([c3a4b3b](https://github.com/apify/crawlee/commit/c3a4b3b0d5be63f1f7a779ff43560ab2b426f3bb))
* **browser-pool:** allow unsetting launch context proxy URL ([#3621](https://github.com/apify/crawlee/issues/3621)) ([d5ab219](https://github.com/apify/crawlee/commit/d5ab219ec65289a6117c9273a93e2a70dbb5793a))
* **browser-pool:** preserve caller's AbortContext across p-limit queue ([#3673](https://github.com/apify/crawlee/issues/3673)) ([c4d58d9](https://github.com/apify/crawlee/commit/c4d58d96a53800d48c375f2e0357546a9e754417)), closes [#3670](https://github.com/apify/crawlee/issues/3670)
* BrowserCrawler closes ctx.page before errorHandler runs on navig… ([#3655](https://github.com/apify/crawlee/issues/3655)) ([ab34886](https://github.com/apify/crawlee/commit/ab348864b31edebb45e2e11f3ded3489131dcc0f))
* change sequential approach to parallel for Iterator first page ([#3402](https://github.com/apify/crawlee/issues/3402)) ([adf3dae](https://github.com/apify/crawlee/commit/adf3daeb0b3000124817b1b2011b2196342e8715)), closes [#3395](https://github.com/apify/crawlee/issues/3395)
* **core:** apply object searchParams in HTTP request options ([#3622](https://github.com/apify/crawlee/issues/3622)) ([d32946e](https://github.com/apify/crawlee/commit/d32946efbdc95bf71dfcae67b4509244e1857956))
* **core:** release storage open queue slot on failure ([#3662](https://github.com/apify/crawlee/issues/3662)) ([18ebc61](https://github.com/apify/crawlee/commit/18ebc61b27263437f6b3814fb774e65c2c4f3b88)), closes [#3661](https://github.com/apify/crawlee/issues/3661)
* correct failed requests delta count in periodic log message ([#3482](https://github.com/apify/crawlee/issues/3482)) ([a098f42](https://github.com/apify/crawlee/commit/a098f420efdcec4b1827327c012c6eb365460838))
* Correctly track the number of requests handled by a crawler ([#3410](https://github.com/apify/crawlee/issues/3410)) ([b2296ce](https://github.com/apify/crawlee/commit/b2296cea708fa1e83bfdf20d94067bfa51a2e2ed)), closes [#3083](https://github.com/apify/crawlee/issues/3083) [#3330](https://github.com/apify/crawlee/issues/3330)
* **e2e:** resolve flaky Camoufox tests due to GitHub rate limits ([#3527](https://github.com/apify/crawlee/issues/3527)) ([08c98cf](https://github.com/apify/crawlee/commit/08c98cf52de5fc227afa97b2ff71c52bbe832ba3)), closes [#3524](https://github.com/apify/crawlee/issues/3524)
* honor custom respectRobotsTxtFile userAgent in enqueueLinks ([#3578](https://github.com/apify/crawlee/issues/3578)) ([1d2528b](https://github.com/apify/crawlee/commit/1d2528b9a0e13841a0acf918e754d42862e84912))
* log warning when Sitemap.load returns empty sitemap due to loading error ([#3462](https://github.com/apify/crawlee/issues/3462)) ([2cf9c1c](https://github.com/apify/crawlee/commit/2cf9c1cd9fca21ea5113ee1404dae3a6a652fec0))
* parse proxy URLs correctly when using `useIncognitoPages` ([#3433](https://github.com/apify/crawlee/issues/3433)) ([db2bb68](https://github.com/apify/crawlee/commit/db2bb6817e0d193471330aeed30d1ead8ecee465))
* Prevent accidental request dropping with `maxRequestsPerCrawl` ([#3531](https://github.com/apify/crawlee/issues/3531)) ([b23319b](https://github.com/apify/crawlee/commit/b23319bbe8c171541f17f343f718867e25bdb620))
* prevent iframe expansion failure on pages with Trusted Types CSP ([#3590](https://github.com/apify/crawlee/issues/3590)) ([c0b9b50](https://github.com/apify/crawlee/commit/c0b9b50518bab6e62c62125aeefba6b919046d63)), closes [#3588](https://github.com/apify/crawlee/issues/3588)
* prevent v3 sitemap discovery init hangs in discoverValidSitemaps ([#3434](https://github.com/apify/crawlee/issues/3434)) ([6c04f92](https://github.com/apify/crawlee/commit/6c04f923ceca6963e25ad73ebd41e480b0d7c0e4)), closes [#3412](https://github.com/apify/crawlee/issues/3412)
* unref BrowserController.close() fallback timer to avoid keeping Node alive longer than needed ([#3671](https://github.com/apify/crawlee/issues/3671)) ([eef94d4](https://github.com/apify/crawlee/commit/eef94d441503c3ee879f396d86a96a5ac7d0edc8))
* using GET for candidate checks - sitemaps ([#3464](https://github.com/apify/crawlee/issues/3464)) ([f82eb04](https://github.com/apify/crawlee/commit/f82eb04673b6a9afd0e56dac374a2fa5c91b42e0)), closes [#3463](https://github.com/apify/crawlee/issues/3463)


### Features

* **adaptive-crawler:** add shouldPropagateError callback to prevent browser fallback ([#3635](https://github.com/apify/crawlee/issues/3635)) ([d3a29d9](https://github.com/apify/crawlee/commit/d3a29d9623bfd3b9b75c496a1c48134532c824e5))
* add `ignoreProxyCertificate` option for the internal `proxy-chain` instance ([#3418](https://github.com/apify/crawlee/issues/3418)) ([02eec66](https://github.com/apify/crawlee/commit/02eec66ecfaef94dd9903940d7969e72cf4b1fd1)), closes [#3369](https://github.com/apify/crawlee/issues/3369)
* add abortDownload context helper to FileDownload ([#3528](https://github.com/apify/crawlee/issues/3528)) ([3b3d8f6](https://github.com/apify/crawlee/commit/3b3d8f685b079dea6594758a5897ba2a3181c3ac))
* Dynamic memory snapshots ([#3471](https://github.com/apify/crawlee/issues/3471)) ([87c67dc](https://github.com/apify/crawlee/commit/87c67dc4084b11f04cc62926489d657041e60e2c)), closes [#3408](https://github.com/apify/crawlee/issues/3408)
* expose Download objects on PlaywrightCrawlingContext ([#3596](https://github.com/apify/crawlee/issues/3596)) ([5dc1627](https://github.com/apify/crawlee/commit/5dc1627deccd3d04d12fefec99b0e119fb87cbe4)), closes [#3583](https://github.com/apify/crawlee/issues/3583)
* Modularize SystemStatus to allow custom backpressure mechanisms ([#3529](https://github.com/apify/crawlee/issues/3529)) ([7159a13](https://github.com/apify/crawlee/commit/7159a13e0fb13661b9d6fa8cae1a0713bdbfb4eb))
* **templates:** use ImpitHttpClient and install optional deps in Docker ([#3603](https://github.com/apify/crawlee/issues/3603)) ([113dca6](https://github.com/apify/crawlee/commit/113dca699960f2018341ee8342b9b6af70252153)), closes [#3601](https://github.com/apify/crawlee/issues/3601)
* **utils:** add sitemapFilter option to parseSitemap ([#3557](https://github.com/apify/crawlee/issues/3557)) ([1d4f6b9](https://github.com/apify/crawlee/commit/1d4f6b9ca44b8224f14584c337bd80209eea3819))


### Performance Improvements

* add lazyIterablePromise to kvs iterators ([#3413](https://github.com/apify/crawlee/issues/3413)) ([2658610](https://github.com/apify/crawlee/commit/2658610a62ae8dca2702f5af222d64f88d91f4a8))





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Bug Fixes

* **adaptive-crawler:** Fix persistence of rendering type detection results ([#3368](https://github.com/apify/crawlee/issues/3368)) ([4abca8b](https://github.com/apify/crawlee/commit/4abca8bacf0636961251b05359f92129f72b7a5c))
* certain redirect responses change request methods ([#3296](https://github.com/apify/crawlee/issues/3296)) ([efac644](https://github.com/apify/crawlee/commit/efac644af2e2fbe942087f160dbd843d9ce3521e)), closes [#2586](https://github.com/apify/crawlee/issues/2586)
* clean turbo cache and tsbuildinfo files in yarn clean ([#3348](https://github.com/apify/crawlee/issues/3348)) ([6cd9456](https://github.com/apify/crawlee/commit/6cd9456b28c4c43cdc1587043854da35b263d680))
* **core:** ensure `maxCrawlDepth` warning is logged only once ([#3337](https://github.com/apify/crawlee/issues/3337)) ([9d01334](https://github.com/apify/crawlee/commit/9d013342c539dd76783bea3cf807041445d3f8f5)), closes [#3336](https://github.com/apify/crawlee/issues/3336)
* handle multiple `BasicCrawler.stop()` calls correctly ([#3324](https://github.com/apify/crawlee/issues/3324)) ([9c0580b](https://github.com/apify/crawlee/commit/9c0580b0c6fefe6f62ce28adacab27c02e7599f1)), closes [#3257](https://github.com/apify/crawlee/issues/3257)
* **impit-client:** pause fromWeb stream to prevent early consumption ([#3347](https://github.com/apify/crawlee/issues/3347)) ([72aacb4](https://github.com/apify/crawlee/commit/72aacb44eaa4802ba81583b4639787d0570f9626)), closes [#555](https://github.com/apify/crawlee/issues/555)
* more permissive accept ([#3373](https://github.com/apify/crawlee/issues/3373)) ([d03af1b](https://github.com/apify/crawlee/commit/d03af1bee6bceae54f18e36386bbeaabdeaf3c2a)), closes [#3242](https://github.com/apify/crawlee/issues/3242)
* remove deprecation from `RequestQueueV1` ([#3341](https://github.com/apify/crawlee/issues/3341)) ([89309bc](https://github.com/apify/crawlee/commit/89309bc00e903f3f5381fa7ef89e566eb3c80706))
* suppress info message for undefined maxRequestsPerCrawl ([#3237](https://github.com/apify/crawlee/issues/3237)) ([f3d9a79](https://github.com/apify/crawlee/commit/f3d9a7967da19fc55837b2433b5dfae312e4b8a7))


### Features

* add `@crawlee/stagehand` package for AI-powered browser automation ([#3331](https://github.com/apify/crawlee/issues/3331)) ([a89cb5a](https://github.com/apify/crawlee/commit/a89cb5abc06ddaa841c98b9b29af13b14dea98f5)), closes [#3064](https://github.com/apify/crawlee/issues/3064)
* Add a counter of in-flight rendering type detections ([#3355](https://github.com/apify/crawlee/issues/3355)) ([565fc34](https://github.com/apify/crawlee/commit/565fc346378b632df690d328ff45b755530cf368))
* implements async iterators ([#3352](https://github.com/apify/crawlee/issues/3352)) ([7f7a4ab](https://github.com/apify/crawlee/commit/7f7a4ab3e21b801983c7d3be2aff84f4a0e83f6e)), closes [#3338](https://github.com/apify/crawlee/issues/3338)
* make `handleCloudflareChallenge` more configurable ([#3247](https://github.com/apify/crawlee/issues/3247)) ([629daf8](https://github.com/apify/crawlee/commit/629daf84aa29aecb5b0326150b0e3fadece9e87a)), closes [#3127](https://github.com/apify/crawlee/issues/3127)
* **utils:** add `discoverValidSitemaps` utility ([#3339](https://github.com/apify/crawlee/issues/3339)) ([29f52ed](https://github.com/apify/crawlee/commit/29f52eddd4992b6b78b96c27e5424074a33f2496))


### Performance Improvements

* drop `tsbuildinfo` from published packages ([#3243](https://github.com/apify/crawlee/issues/3243)) ([3450f27](https://github.com/apify/crawlee/commit/3450f27880afb9e9d857a54d9212b54c397aed91)), closes [#3239](https://github.com/apify/crawlee/issues/3239)





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)


### Bug Fixes

* await retries inside `_timeoutAndRetry` ([#3206](https://github.com/apify/crawlee/issues/3206)) ([9c1cf6d](https://github.com/apify/crawlee/commit/9c1cf6d68acd356af8b7dbd682141357d789e3fb)), closes [/github.com/apify/crawlee/pull/3188#discussion_r2410256271](https://github.com//github.com/apify/crawlee/pull/3188/issues/discussion_r2410256271)
* **cli:** support creating projects with names that start with a number ([#3219](https://github.com/apify/crawlee/issues/3219)) ([3f37845](https://github.com/apify/crawlee/commit/3f37845899a88d4e41df56c996aa05b5ee28a2e8)), closes [#3213](https://github.com/apify/crawlee/issues/3213)
* use shared enqueue links wrapper in `AdaptivePlaywrightCrawler` ([#3188](https://github.com/apify/crawlee/issues/3188)) ([9569d19](https://github.com/apify/crawlee/commit/9569d191933325d93f6c66754274b63fd272fc59))


### Features

* support custom `userAgent` with `respectRobotsTxtFile` ([#3226](https://github.com/apify/crawlee/issues/3226)) ([354252d](https://github.com/apify/crawlee/commit/354252dee44c5ea618a12e087acb24b9e0f555c7)), closes [#3222](https://github.com/apify/crawlee/issues/3222)





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)


### Bug Fixes

* correctly apply `launchOptions` with `useIncognitoPages` ([#3181](https://github.com/apify/crawlee/issues/3181)) ([84a4b70](https://github.com/apify/crawlee/commit/84a4b709ee59d9edbcdc9a19559fefa4e9139ba4)), closes [/github.com/apify/crawlee/issues/3173#issuecomment-3346728227](https://github.com//github.com/apify/crawlee/issues/3173/issues/issuecomment-3346728227) [#3173](https://github.com/apify/crawlee/issues/3173) [#3173](https://github.com/apify/crawlee/issues/3173)
* enable `systemInfoV2` by default ([#3208](https://github.com/apify/crawlee/issues/3208)) ([617a343](https://github.com/apify/crawlee/commit/617a343d4f594635adfff3c41a3632a19144749a))
* Re-export MemoryStorage from the crawlee package ([#3200](https://github.com/apify/crawlee/issues/3200)) ([e183ea9](https://github.com/apify/crawlee/commit/e183ea9b239a985fe64729dd8132fbe4d13f73d8))


### Features

* export cheerio types in all crawler packages ([#3204](https://github.com/apify/crawlee/issues/3204)) ([f05790b](https://github.com/apify/crawlee/commit/f05790b8c4e77056fd3cdbdd6d6abe3186ddf104))


### Performance Improvements

* don't await `crawler.setStatusMessage` ([#3207](https://github.com/apify/crawlee/issues/3207)) ([1a67ffb](https://github.com/apify/crawlee/commit/1a67ffbf22e0ecf034d30a2215c4bd0f0ecbf41e))





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)


### Bug Fixes

* use correct config for storage classes to avoid memory leaks ([#3144](https://github.com/apify/crawlee/issues/3144)) ([911a2eb](https://github.com/apify/crawlee/commit/911a2eb45cdb5e3fc0e6a96471af86b43bc828bf))


### Performance Improvements

* Improve glob performance by reusing minimatch objects ([#3168](https://github.com/apify/crawlee/issues/3168)) ([e5632e2](https://github.com/apify/crawlee/commit/e5632e2700198d75ca955ef3d2ffb609dbf0f050))





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)


### Bug Fixes

* `ImpitHttpClient` respects the internal `Request` timeout ([#3103](https://github.com/apify/crawlee/issues/3103)) ([a35376d](https://github.com/apify/crawlee/commit/a35376d2ce0a7dee15ec01aa04f42ba59bb82ea8))
* `proxyUrls` list can contain `null` ([#3142](https://github.com/apify/crawlee/issues/3142)) ([dc39cc2](https://github.com/apify/crawlee/commit/dc39cc223a90d0c97c60c5a715bdf524cc32bbac)), closes [#3136](https://github.com/apify/crawlee/issues/3136)
* don't fail `exportData` calls on empty datasets ([#3115](https://github.com/apify/crawlee/issues/3115)) ([298f170](https://github.com/apify/crawlee/commit/298f170ef032f76d5b252e2a08971bfd161a7ef5)), closes [#2734](https://github.com/apify/crawlee/issues/2734)
* respect `maxCrawlDepth` with a custom enqueueLinks `transformRequestFunction` ([#3159](https://github.com/apify/crawlee/issues/3159)) ([e2ecb74](https://github.com/apify/crawlee/commit/e2ecb745da6105d8d083b30b8b68197e53b1cf84))


### Features

* add `collectAllKeys` option for `BasicCrawler.exportData` ([#3129](https://github.com/apify/crawlee/issues/3129)) ([2ddfc9c](https://github.com/apify/crawlee/commit/2ddfc9c6108207d3289ee92fe3c5b646611cc508)), closes [#3007](https://github.com/apify/crawlee/issues/3007)
* add `TandemRequestProvider` for combined `RequestList` and `RequestQueue` usage ([#2914](https://github.com/apify/crawlee/issues/2914)) ([4ca450f](https://github.com/apify/crawlee/commit/4ca450f08b9fb69ae3b2ba3fc66361f14631b15b)), closes [#2499](https://github.com/apify/crawlee/issues/2499)





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/root





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)


### Bug Fixes

* don't retire browsers with long-running `pre|postLaunchHooks` prematurely ([#3062](https://github.com/apify/crawlee/issues/3062)) ([681660e](https://github.com/apify/crawlee/commit/681660e35a1ceaca5e96a7f61d5a7c66ec32bcde))
* respect `exclude` option in `enqueueLinksByClickingElements` ([#3058](https://github.com/apify/crawlee/issues/3058)) ([013eb02](https://github.com/apify/crawlee/commit/013eb028b6ecf05f83f8790a4a6164b9c4873733))
* retry on blocked status codes in `HttpCrawler` ([#3060](https://github.com/apify/crawlee/issues/3060)) ([b5fcd79](https://github.com/apify/crawlee/commit/b5fcd79324ed61c6591fbdc9ffba67b35dc54fde)), closes [/github.com/apify/crawlee/blob/f68d2a95d67cc6230122dc1a5226c57ca23d0ae7/packages/browser-crawler/src/internals/browser-crawler.ts#L481-L486](https://github.com//github.com/apify/crawlee/blob/f68d2a95d67cc6230122dc1a5226c57ca23d0ae7/packages/browser-crawler/src/internals/browser-crawler.ts/issues/L481-L486) [#3029](https://github.com/apify/crawlee/issues/3029)
* validation of iterables when adding requests to the queue ([#3091](https://github.com/apify/crawlee/issues/3091)) ([529a1dd](https://github.com/apify/crawlee/commit/529a1dd57278efef4fb2013e79a09fd1bc8594a5)), closes [#3063](https://github.com/apify/crawlee/issues/3063)


### Features

* add `maxCrawlDepth` crawler option ([#3045](https://github.com/apify/crawlee/issues/3045)) ([0090df9](https://github.com/apify/crawlee/commit/0090df93a12df9918d016cf2f1378f1f7d40557d)), closes [#2633](https://github.com/apify/crawlee/issues/2633)
* Add llms.txt and llms-full.txt generator  ([#3061](https://github.com/apify/crawlee/issues/3061)) ([79f3ba5](https://github.com/apify/crawlee/commit/79f3ba529f03576c72134a75f0772e2652e2a0e2)), closes [#3046](https://github.com/apify/crawlee/issues/3046)





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)


### Bug Fixes

* call `onSkippedRequest` for `AdaptivePlaywrightCrawler.enqueueLinks` ([#3043](https://github.com/apify/crawlee/issues/3043)) ([fc23d34](https://github.com/apify/crawlee/commit/fc23d34ba7fa0daded253a0a958fe9b7bb32e5ca)), closes [#3026](https://github.com/apify/crawlee/issues/3026) [#3039](https://github.com/apify/crawlee/issues/3039)
* improve enqueueLinks `limit` checking ([#3038](https://github.com/apify/crawlee/issues/3038)) ([2774124](https://github.com/apify/crawlee/commit/277412468dc00a385080c3570c24faac76e764ca)), closes [#3037](https://github.com/apify/crawlee/issues/3037)





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)


### Bug Fixes

* Do not log 'malformed sitemap content' on network errors in `Sitemap.tryCommonNames` ([#3015](https://github.com/apify/crawlee/issues/3015)) ([64a090f](https://github.com/apify/crawlee/commit/64a090ffbba5c69730ec0616e415a1eadf4bc7b3)), closes [#2884](https://github.com/apify/crawlee/issues/2884)
* Fix link filtering in enqueueLinks in AdaptivePlaywrightCrawler ([#3021](https://github.com/apify/crawlee/issues/3021)) ([8a3b6f8](https://github.com/apify/crawlee/commit/8a3b6f8847586eb3b0865fe93053468e1605399c)), closes [#2525](https://github.com/apify/crawlee/issues/2525)


### Features

* Accept (Async)Iterables in `addRequests` methods ([#3013](https://github.com/apify/crawlee/issues/3013)) ([a4ab748](https://github.com/apify/crawlee/commit/a4ab74852c3c60bdbc96035f54b16d125220f699)), closes [#2980](https://github.com/apify/crawlee/issues/2980)
* Report links skipped because of various filter conditions ([#3026](https://github.com/apify/crawlee/issues/3026)) ([5a867bc](https://github.com/apify/crawlee/commit/5a867bc28135803b55c765ec12e6fd04017ce53d)), closes [#3016](https://github.com/apify/crawlee/issues/3016)





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)


### Bug Fixes

* Do not enqueue more links than what the crawler is capable of processing ([#2990](https://github.com/apify/crawlee/issues/2990)) ([ea094c8](https://github.com/apify/crawlee/commit/ea094c819232e0b30bc550270836d10506eb9454)), closes [#2728](https://github.com/apify/crawlee/issues/2728)
* Persist rendering type detection results in `AdaptivePlaywrightCrawler` ([#2987](https://github.com/apify/crawlee/issues/2987)) ([76431ba](https://github.com/apify/crawlee/commit/76431badf8a55892303d9b53fe23e029fad9cb18)), closes [#2899](https://github.com/apify/crawlee/issues/2899)


### Features

* **dataset:** add collectAllKeys option for full CSV export ([#2945](https://github.com/apify/crawlee/issues/2945)) ([#3007](https://github.com/apify/crawlee/issues/3007)) ([3b629da](https://github.com/apify/crawlee/commit/3b629da9418c052419381087d3ab1871a5c8718b))
* support `KVS.listKeys()` `prefix` and `collection` parameters ([#3001](https://github.com/apify/crawlee/issues/3001)) ([5c4726d](https://github.com/apify/crawlee/commit/5c4726df96e358a9bbf44a0cd2760e4e269f0fae)), closes [#2974](https://github.com/apify/crawlee/issues/2974)





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)


### Bug Fixes

* use merged cookies correctly in `GotScrapingHttpClient` ([#3000](https://github.com/apify/crawlee/issues/3000)) ([a2985f2](https://github.com/apify/crawlee/commit/a2985f259f068fbe00aed931a812b8a8755282cb)), closes [#2991](https://github.com/apify/crawlee/issues/2991)





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)


### Bug Fixes

* enable full cookie support for `ImpitHttpClient` ([#2991](https://github.com/apify/crawlee/issues/2991)) ([120f0a7](https://github.com/apify/crawlee/commit/120f0a7968670eaab14d217e12c09b4dba216d7d))
* ensure `PlaywrightGotoOptions` won't result in `unknown` when playwright is not installed ([#2995](https://github.com/apify/crawlee/issues/2995)) ([93eba38](https://github.com/apify/crawlee/commit/93eba38b9cd88e543717f885b2c5644f63979bc9)), closes [#2994](https://github.com/apify/crawlee/issues/2994)
* extract only `body` from `iframe` elements ([#2986](https://github.com/apify/crawlee/issues/2986)) ([c36166e](https://github.com/apify/crawlee/commit/c36166e24887ca6de12f0c60ef010256fa830c31)), closes [#2979](https://github.com/apify/crawlee/issues/2979)





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)


### Features

* add `MinimumSpeedStream` and `ByteCounterStream` helpers ([#2970](https://github.com/apify/crawlee/issues/2970)) ([921c4ee](https://github.com/apify/crawlee/commit/921c4ee3401bd41b8a197b955474bc297152e58b))
* Allow the AdaptivePlaywrightCrawler result comparator to signal an inconclusive result ([#2975](https://github.com/apify/crawlee/issues/2975)) ([7ba8906](https://github.com/apify/crawlee/commit/7ba8906158e2dbc474de1b1e89937562abe76877))





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)


### Bug Fixes

* **core:** respect `systemInfoV2` in snapshotter ([#2961](https://github.com/apify/crawlee/issues/2961)) ([4100eab](https://github.com/apify/crawlee/commit/4100eabf171d1dfc33ff312cbedf4e178d34ebdf)), closes [#2958](https://github.com/apify/crawlee/issues/2958)
* **core:** use short timeouts for periodic `KVS.setRecord` calls ([#2962](https://github.com/apify/crawlee/issues/2962)) ([d31d90e](https://github.com/apify/crawlee/commit/d31d90e5288ea80b3ed6ec4a75a4b8f87686a2c4))
* **core:** optimize request unlocking to get rid of unnecessary unlock calls ([#2963](https://github.com/apify/crawlee/issues/2963)) ([a433037](https://github.com/apify/crawlee/commit/a433037f307ed3490a1ef5df334f1f9a9044510d))
* **social:** extract emails from each text node separately ([#2952](https://github.com/apify/crawlee/issues/2952)) ([799afc1](https://github.com/apify/crawlee/commit/799afc1dbb6843efa9d585823674ea75b9b352ea))


### Features

* **impit-client:** bump `impit` version to v0.4 ([#2954](https://github.com/apify/crawlee/issues/2954)) ([7a1bf10](https://github.com/apify/crawlee/commit/7a1bf101250757d3a89f17c8bfd07267a46750bb))





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)


### Bug Fixes

* await `_createPageForBrowser` in browser pool ([#2950](https://github.com/apify/crawlee/issues/2950)) ([27ba74b](https://github.com/apify/crawlee/commit/27ba74bacfcaa0467e7d97eb27d6a9c1d9cea9be)), closes [#2789](https://github.com/apify/crawlee/issues/2789)
* convert `[@apilink](https://github.com/apilink)` to `[@link](https://github.com/link)` on build ([#2949](https://github.com/apify/crawlee/issues/2949)) ([abe1dee](https://github.com/apify/crawlee/commit/abe1deeb87adef74ad9cabab97593243fcb29c0b)), closes [#2717](https://github.com/apify/crawlee/issues/2717)
* disable default fingerprints in the Camoufox template ([#2928](https://github.com/apify/crawlee/issues/2928)) ([6dffa00](https://github.com/apify/crawlee/commit/6dffa00d2b2077e8caece3983ac555d4c629d4fe))
* Fix trailing slash removal in BrowserPool ([#2921](https://github.com/apify/crawlee/issues/2921)) ([c1fc439](https://github.com/apify/crawlee/commit/c1fc439e8e9cf74808912c66a1915f1bfd345b5f)), closes [#2878](https://github.com/apify/crawlee/issues/2878)
* Fix useState behavior in adaptive crawler ([#2941](https://github.com/apify/crawlee/issues/2941)) ([5282381](https://github.com/apify/crawlee/commit/52823818bd66995c1512b433e6d82755c487cb58))
* Persist SitemapRequestList state periodically ([#2923](https://github.com/apify/crawlee/issues/2923)) ([e6e7a9f](https://github.com/apify/crawlee/commit/e6e7a9feed5d8281c36a83fc5edc2f5cb6e783fd)), closes [#2897](https://github.com/apify/crawlee/issues/2897)
* respect `autoscaledPoolOptions.isTaskReadyFunction` option ([#2948](https://github.com/apify/crawlee/issues/2948)) ([fe2d206](https://github.com/apify/crawlee/commit/fe2d206b46afabb18c83e8af11fa03f085f4cd4e)), closes [#2922](https://github.com/apify/crawlee/issues/2922)
* **statistics:** track actual request.retryCount in Statistics ([#2940](https://github.com/apify/crawlee/issues/2940)) ([c9f7f54](https://github.com/apify/crawlee/commit/c9f7f5494ac4895a30b283a5defe382db0cdea26))


### Features

* pass `response` to `FileDownload.streamHandler` ([#2930](https://github.com/apify/crawlee/issues/2930)) ([008c4c7](https://github.com/apify/crawlee/commit/008c4c7d879195a492bbbdb9dcda23acad4d51e1))





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)


### Features

* add `onSkippedRequest` option ([#2916](https://github.com/apify/crawlee/issues/2916)) ([764f992](https://github.com/apify/crawlee/commit/764f99203627b6a44d2ee90d623b8b0e6ecbffb5)), closes [#2910](https://github.com/apify/crawlee/issues/2910)





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)


### Bug Fixes

* don't double increment session usage count in `BrowserCrawler` ([#2908](https://github.com/apify/crawlee/issues/2908)) ([3107e55](https://github.com/apify/crawlee/commit/3107e5511142a3579adc2348fcb6a9dcadd5c0b9)), closes [#2851](https://github.com/apify/crawlee/issues/2851)
* rename `RobotsFile` to `RobotsTxtFile` ([#2913](https://github.com/apify/crawlee/issues/2913)) ([3160f71](https://github.com/apify/crawlee/commit/3160f717e865326476d78089d778cbc7d35aa58d)), closes [#2910](https://github.com/apify/crawlee/issues/2910)
* treat `406` as other `4xx` status codes in `HttpCrawler` ([#2907](https://github.com/apify/crawlee/issues/2907)) ([b0e6f6d](https://github.com/apify/crawlee/commit/b0e6f6d3fc4455de467baf666e0f67f8738cc57f)), closes [#2892](https://github.com/apify/crawlee/issues/2892)


### Features

* add `respectRobotsTxtFile` crawler option ([#2910](https://github.com/apify/crawlee/issues/2910)) ([0eabed1](https://github.com/apify/crawlee/commit/0eabed1f13070d902c2c67b340621830a7f64464))





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)


### Bug Fixes

* **cheerio:** don't decode HTML entities in `context.body` ([#2838](https://github.com/apify/crawlee/issues/2838)) ([32d6d0e](https://github.com/apify/crawlee/commit/32d6d0ee7e7eaad1a401f4884926f31e0f68cc55)), closes [#2401](https://github.com/apify/crawlee/issues/2401)
* install browser in the `camoufox` template correctly ([#2864](https://github.com/apify/crawlee/issues/2864)) ([a9d008c](https://github.com/apify/crawlee/commit/a9d008c6f36a6cb1b6bc827cb0323ed9d6f6b536)), closes [#2863](https://github.com/apify/crawlee/issues/2863)
* Make log message in RequestQueue.isFinished more accurate ([#2848](https://github.com/apify/crawlee/issues/2848)) ([3d124ae](https://github.com/apify/crawlee/commit/3d124aee8f6fa096df0daafad4bb9d07b0ae4684))
* Simplified RequestQueueV2 implementation ([#2775](https://github.com/apify/crawlee/issues/2775)) ([d1a094a](https://github.com/apify/crawlee/commit/d1a094a47eaecbf367b222f9b8c14d7da5d3e03a)), closes [#2767](https://github.com/apify/crawlee/issues/2767) [#2700](https://github.com/apify/crawlee/issues/2700)


### Features

* Camoufox-based crawler template ([#2842](https://github.com/apify/crawlee/issues/2842)) ([7f08de4](https://github.com/apify/crawlee/commit/7f08de4c73812cb957828dec9946ca7f385739e4)), closes [#2836](https://github.com/apify/crawlee/issues/2836)
* improved cross platform metric collection ([#2834](https://github.com/apify/crawlee/issues/2834)) ([e41b2f7](https://github.com/apify/crawlee/commit/e41b2f744513dd80aa05336eedfa1c08c54d3832)), closes [#2771](https://github.com/apify/crawlee/issues/2771)
* **playwright:** add `handleCloudflareChallenge` helper ([#2865](https://github.com/apify/crawlee/issues/2865)) ([9a1725f](https://github.com/apify/crawlee/commit/9a1725f7b87fb70194fc31858500cb35639fb964))
* remove old docker CI ([#2831](https://github.com/apify/crawlee/issues/2831)) ([7f09d56](https://github.com/apify/crawlee/commit/7f09d56ed5776d92a11feee3a5e61255301d0099))
* use native `impit` streaming ([#2833](https://github.com/apify/crawlee/issues/2833)) ([af2fe23](https://github.com/apify/crawlee/commit/af2fe2315b3b36e7e2466f452c1df9c63abd156b)), closes [#2756](https://github.com/apify/crawlee/issues/2756)





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)


### Bug Fixes

* **core:** type definition of Dataset.reduce ([#2774](https://github.com/apify/crawlee/issues/2774)) ([59bc6d1](https://github.com/apify/crawlee/commit/59bc6d12cbd9e81c06ee18d0a6390b7806e346ae)), closes [#2773](https://github.com/apify/crawlee/issues/2773)
* destructure `CrawlerRunOptions` before passing them to `addRequests` ([#2803](https://github.com/apify/crawlee/issues/2803)) ([02a598c](https://github.com/apify/crawlee/commit/02a598c2a501957f04ca3a2362bcee289ef861c0)), closes [#2802](https://github.com/apify/crawlee/issues/2802)
* graceful `BasicCrawler` tidy-up on `CriticalError` ([#2817](https://github.com/apify/crawlee/issues/2817)) ([53331e8](https://github.com/apify/crawlee/commit/53331e82ee66274316add7cadb4afec1ce2d4bcf)), closes [#2807](https://github.com/apify/crawlee/issues/2807)


### Features

* `impit`-based `HttpClient` implementation ([#2787](https://github.com/apify/crawlee/issues/2787)) ([61d7ffa](https://github.com/apify/crawlee/commit/61d7ffae8aff8dd4451fea63ecc0d25c243a6271))
* add support for parsing comma-separated list environment variables ([#2765](https://github.com/apify/crawlee/issues/2765)) ([4e50c47](https://github.com/apify/crawlee/commit/4e50c474f60df66585c6decf07532c790c8e63a7))
* stopping the crawlers gracefully with `BasicCrawler.stop()` ([#2792](https://github.com/apify/crawlee/issues/2792)) ([af2966f](https://github.com/apify/crawlee/commit/af2966f65caeaf4273fd0a8ab583a7857e4330ab)), closes [#2777](https://github.com/apify/crawlee/issues/2777)





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)


### Bug Fixes

* log status message timeouts to debug level ([55ee44a](https://github.com/apify/crawlee/commit/55ee44aaf5e73c2a9d96d973a4aae111ab2e0025))
* **social:** support new URL formats for Facebook, YouTube and X ([#2758](https://github.com/apify/crawlee/issues/2758)) ([4c95847](https://github.com/apify/crawlee/commit/4c95847d5cedd6514620ccab31d5b242ba76de80)), closes [#525](https://github.com/apify/crawlee/issues/525)


### Features

* `tieredProxyUrls` accept `null` for switching the proxy off ([#2743](https://github.com/apify/crawlee/issues/2743)) ([82f4ea9](https://github.com/apify/crawlee/commit/82f4ea99f632526649ad73e3246b9bdf63a6788a)), closes [#2740](https://github.com/apify/crawlee/issues/2740)





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)


### Bug Fixes

* `.trim()` urls from pretty-printed sitemap.xml files ([#2709](https://github.com/apify/crawlee/issues/2709)) ([802a6fe](https://github.com/apify/crawlee/commit/802a6fea7b2125e2b36d740fc2d5d131de5d53ed)), closes [#2698](https://github.com/apify/crawlee/issues/2698)
* ensure correct column order in CSV export ([#2734](https://github.com/apify/crawlee/issues/2734)) ([b66784f](https://github.com/apify/crawlee/commit/b66784f89f011c2f972d73ec9cd47235a0411d1c)), closes [#2718](https://github.com/apify/crawlee/issues/2718)
* ignore errors from iframe content extraction ([#2714](https://github.com/apify/crawlee/issues/2714)) ([627e5c2](https://github.com/apify/crawlee/commit/627e5c2fbadce63c7e631217cd0e735597c0ce08)), closes [#2708](https://github.com/apify/crawlee/issues/2708)
* update `fingerprintGeneratorOptions` types ([#2705](https://github.com/apify/crawlee/issues/2705)) ([fcb098d](https://github.com/apify/crawlee/commit/fcb098d6357b69e6d1790765076e4fe4146c8143)), closes [#2703](https://github.com/apify/crawlee/issues/2703)


### Features

* allow using other HTTP clients ([#2661](https://github.com/apify/crawlee/issues/2661)) ([568c655](https://github.com/apify/crawlee/commit/568c6556d79ce91654c8a715d1d1729d7d6ed8ef)), closes [#2659](https://github.com/apify/crawlee/issues/2659)





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)


### Bug Fixes

* `forefront` request fetching in RQv2 ([#2689](https://github.com/apify/crawlee/issues/2689)) ([03951bd](https://github.com/apify/crawlee/commit/03951bdba8fb34f6bed00d1b68240ff7cd0bacbf)), closes [#2669](https://github.com/apify/crawlee/issues/2669)
* `prolong-` and `deleteRequestLock` `forefront` option ([#2690](https://github.com/apify/crawlee/issues/2690)) ([cba8da3](https://github.com/apify/crawlee/commit/cba8da31312bcc4228662c79c4472e35278627c1)), closes [#2681](https://github.com/apify/crawlee/issues/2681) [#2689](https://github.com/apify/crawlee/issues/2689) [#2669](https://github.com/apify/crawlee/issues/2669)
* check `.isFinished()` before `RequestList` reads ([#2695](https://github.com/apify/crawlee/issues/2695)) ([6fa170f](https://github.com/apify/crawlee/commit/6fa170fbe16c326307b8a58c09c07f64afb64bb2))
* **core:** accept `UInt8Array` in `KVS.setValue()` ([#2682](https://github.com/apify/crawlee/issues/2682)) ([8ef0e60](https://github.com/apify/crawlee/commit/8ef0e60ca6fb2f4ec1b0d1aec6dcd53fcfb398b3))
* **core:** trigger `errorHandler` for session errors ([#2683](https://github.com/apify/crawlee/issues/2683)) ([7d72bcb](https://github.com/apify/crawlee/commit/7d72bcb36f32933c6251382e5efd28a284e9267d)), closes [#2678](https://github.com/apify/crawlee/issues/2678)
* decode special characters in proxy `username` and `password` ([#2696](https://github.com/apify/crawlee/issues/2696)) ([0f0fcc5](https://github.com/apify/crawlee/commit/0f0fcc594685a29472b407a7c39d48b21f24375a))
* **http-crawler:** avoid crashing when gotOptions.cache is on ([#2686](https://github.com/apify/crawlee/issues/2686)) ([1106d3a](https://github.com/apify/crawlee/commit/1106d3aeccd9d1aca8b2630d720d3ea6a1c955f6))
* **puppeteer:** rename `ignoreHTTPSErrors` to `acceptInsecureCerts` to support v23 ([#2684](https://github.com/apify/crawlee/issues/2684)) ([f3927e6](https://github.com/apify/crawlee/commit/f3927e6c3487deef4a2a6b0face04d3742ecd5dd))
* respect `forefront` option in `MemoryStorage`'s `RequestQueue` ([#2681](https://github.com/apify/crawlee/issues/2681)) ([b0527f9](https://github.com/apify/crawlee/commit/b0527f948b73e3b74ac77e58f9184b34c1adab3a)), closes [#2669](https://github.com/apify/crawlee/issues/2669)





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)


### Bug Fixes

* `SitemapRequestList.teardown()` doesn't break `persistState` calls ([#2673](https://github.com/apify/crawlee/issues/2673)) ([fb2c5cd](https://github.com/apify/crawlee/commit/fb2c5cdaa47e2d3a91ade726cfba3091917a0137)), closes [/github.com/apify/crawlee/blob/f3eb99d9fa9a7aa0ec1dcb9773e666a9ac14fb76/packages/core/src/storages/sitemap_request_list.ts#L446](https://github.com//github.com/apify/crawlee/blob/f3eb99d9fa9a7aa0ec1dcb9773e666a9ac14fb76/packages/core/src/storages/sitemap_request_list.ts/issues/L446) [#2672](https://github.com/apify/crawlee/issues/2672)





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)


### Bug Fixes

* improve `FACEBOOK_REGEX` to match older style page URLs ([#2650](https://github.com/apify/crawlee/issues/2650)) ([a005e69](https://github.com/apify/crawlee/commit/a005e699682cbf4bb2e48ff92cf2bbf3e0d2be26)), closes [#2216](https://github.com/apify/crawlee/issues/2216)
* **RequestQueueV2:** reset recently handled cache too if the queue is pending for too long ([#2656](https://github.com/apify/crawlee/issues/2656)) ([51a69bc](https://github.com/apify/crawlee/commit/51a69bc1f2084c4d7ef3b7bdab3695b77af29540))





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)


### Bug Fixes

* **RequestQueueV2:** remove `inProgress` cache, rely solely on locked states ([#2601](https://github.com/apify/crawlee/issues/2601)) ([57fcb08](https://github.com/apify/crawlee/commit/57fcb0804a9f1268039d1e2b246c515ceca7e405))
* use namespace imports for cheerio to be compatible with v1 ([#2641](https://github.com/apify/crawlee/issues/2641)) ([f48296f](https://github.com/apify/crawlee/commit/f48296f6cba7b81fe102d4b874505c27f93d9fc1))
* Use the correct mutex in memory storage RequestQueueClient ([#2623](https://github.com/apify/crawlee/issues/2623)) ([2fa8a29](https://github.com/apify/crawlee/commit/2fa8a29b815689f041f3d06cc0563e77e02e05f4))


### Features

* `globs` & `regexps` for `SitemapRequestList` ([#2631](https://github.com/apify/crawlee/issues/2631)) ([b5fd3a9](https://github.com/apify/crawlee/commit/b5fd3a9e3f6b189b86c0fb89a37b66c08ff3fe5d))
* resilient sitemap loading ([#2619](https://github.com/apify/crawlee/issues/2619)) ([1dd7660](https://github.com/apify/crawlee/commit/1dd76601e03de4541964116b3a77376e233ea22b))





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)


### Bug Fixes

* use `getHTML` in the shadow root expansion ([#2587](https://github.com/apify/crawlee/issues/2587)) ([a244d62](https://github.com/apify/crawlee/commit/a244d62cca03d628677eca8a5adcf41e33c51dee)), closes [#2583](https://github.com/apify/crawlee/issues/2583)





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)


### Features

* add `iframe` expansion to `parseWithCheerio` in browsers ([#2542](https://github.com/apify/crawlee/issues/2542)) ([328d085](https://github.com/apify/crawlee/commit/328d08598807782b3712bd543e394fe9a000a85d)), closes [#2507](https://github.com/apify/crawlee/issues/2507)
* add `ignoreIframes` opt-out from the Cheerio iframe expansion ([#2562](https://github.com/apify/crawlee/issues/2562)) ([474a8dc](https://github.com/apify/crawlee/commit/474a8dc06a567cde0651d385fdac9c350ddf4508))
* Sitemap-based request list implementation ([#2498](https://github.com/apify/crawlee/issues/2498)) ([7bf8f0b](https://github.com/apify/crawlee/commit/7bf8f0bcd4cc81e02c7cc60e82dfe7a0cdd80938))





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)


### Bug Fixes

* allow creating new adaptive crawler instance without any parameters ([9b7f595](https://github.com/apify/crawlee/commit/9b7f595a2d70cab5c50e188581b21b0ef7e51780))
* declare missing peer dependencies in `@crawlee/browser` package ([#2532](https://github.com/apify/crawlee/issues/2532)) ([3357c7f](https://github.com/apify/crawlee/commit/3357c7fc5ab071b12f72097c190dbee9990e3751))
* fix detection of HTTP site when using the `useState` in adaptive crawler ([#2530](https://github.com/apify/crawlee/issues/2530)) ([7e195c1](https://github.com/apify/crawlee/commit/7e195c17cf1d9beae7f6f068fe505f1334a3a5b3))
* mark `context.request.loadedUrl` and `id` as required inside the request handler ([#2531](https://github.com/apify/crawlee/issues/2531)) ([2b54660](https://github.com/apify/crawlee/commit/2b546600691d84852a2f9ef42f273cecf818d66d))





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)


### Bug Fixes

* add `waitForAllRequestsToBeAdded` option to `enqueueLinks` helper ([925546b](https://github.com/apify/crawlee/commit/925546b31130076c2dec98a83a42d15c216589a0)), closes [#2318](https://github.com/apify/crawlee/issues/2318)
* add missing `useState` implementation into crawling context ([eec4a71](https://github.com/apify/crawlee/commit/eec4a71769f1236ca0876a4a32288241b1b63db1))
* make `crawler.log` publicly accessible ([#2526](https://github.com/apify/crawlee/issues/2526)) ([3e9e665](https://github.com/apify/crawlee/commit/3e9e6652c0b5e4d0c2707985abbad7d80336b9af))
* **playwright:** allow passing new context options in `launchOptions` on type level ([0519d40](https://github.com/apify/crawlee/commit/0519d4099d257bbc40ed091c131a674ea5f8d731)), closes [#1849](https://github.com/apify/crawlee/issues/1849)
* respect `crawler.log` when creating child logger for `Statistics` ([0a0d75d](https://github.com/apify/crawlee/commit/0a0d75d40b5f78b329589535bbe3e0e84be76a7e)), closes [#2412](https://github.com/apify/crawlee/issues/2412)





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)


### Bug Fixes

* **adaptive-crawler:** log only once for the committed request handler execution ([#2524](https://github.com/apify/crawlee/issues/2524)) ([533bd3f](https://github.com/apify/crawlee/commit/533bd3f04671d54273f0861664d316269d08fbfb))
* increase timeout for retiring inactive browsers ([#2523](https://github.com/apify/crawlee/issues/2523)) ([195f176](https://github.com/apify/crawlee/commit/195f1766a03293db19caa33f9fc3d4ab08081f71))
* respect implicit router when no `requestHandler` is provided in `AdaptiveCrawler` ([#2518](https://github.com/apify/crawlee/issues/2518)) ([31083aa](https://github.com/apify/crawlee/commit/31083aa27ddd51827f73c7ac4290379ec7a81283))
* revert the scaling steps back to 5% ([5bf32f8](https://github.com/apify/crawlee/commit/5bf32f855ad84037e68dd9053930fa7be4267cac))


### Features

* add `waitForSelector` context helper + `parseWithCheerio` in adaptive crawler ([#2522](https://github.com/apify/crawlee/issues/2522)) ([6f88e73](https://github.com/apify/crawlee/commit/6f88e738d43ab4774dc4ef3f78775a5d88728e0d))
* log desired concurrency in the default status message ([9f0b796](https://github.com/apify/crawlee/commit/9f0b79684d9e27e6ba29634e7da2e9a095367eda))





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)


### Bug Fixes

* Autodetect sitemap filetype from content ([#2497](https://github.com/apify/crawlee/issues/2497)) ([62a9f40](https://github.com/apify/crawlee/commit/62a9f4036dba92d07547af489ac8b6c7974faa6f)), closes [#2461](https://github.com/apify/crawlee/issues/2461)
* improve fix for double extension in KVS with HTML files ([#2505](https://github.com/apify/crawlee/issues/2505)) ([157927d](https://github.com/apify/crawlee/commit/157927d67f42342c20fdf01ef81bdafd7095f0b8)), closes [#2419](https://github.com/apify/crawlee/issues/2419)


### Features

* Loading sitemaps from string ([#2496](https://github.com/apify/crawlee/issues/2496)) ([38ed0d6](https://github.com/apify/crawlee/commit/38ed0d6ad90a868df9c02632334fec8db9ef29a0)), closes [#2460](https://github.com/apify/crawlee/issues/2460)





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)


### Bug Fixes

* adjust `URL_NO_COMMAS_REGEX` regexp to allow single character hostnames ([#2492](https://github.com/apify/crawlee/issues/2492)) ([ec802e8](https://github.com/apify/crawlee/commit/ec802e85f54022616e5bdcc1a6fd1bd43e1b3ace)), closes [#2487](https://github.com/apify/crawlee/issues/2487)
* investigate and temp fix for possible 0-concurrency bug in RQv2 ([#2494](https://github.com/apify/crawlee/issues/2494)) ([4ebe820](https://github.com/apify/crawlee/commit/4ebe820573b269c2d0a6eff20cfd7787debc63c0))
* provide URLs to the error snapshot ([#2482](https://github.com/apify/crawlee/issues/2482)) ([7f64145](https://github.com/apify/crawlee/commit/7f64145308dfdb3909d4fcf945759a7d6344e2f5)), closes [/github.com/apify/apify-sdk-js/blob/master/packages/apify/src/key_value_store.ts#L25](https://github.com//github.com/apify/apify-sdk-js/blob/master/packages/apify/src/key_value_store.ts/issues/L25)





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)


### Bug Fixes

* `EnqueueStrategy.All` erroring with links using unsupported protocols ([#2389](https://github.com/apify/crawlee/issues/2389)) ([8db3908](https://github.com/apify/crawlee/commit/8db39080b7711ba3c27dff7fce1170ddb0ee3d05))
* conversion between tough cookies and browser pool cookies ([#2443](https://github.com/apify/crawlee/issues/2443)) ([74f73ab](https://github.com/apify/crawlee/commit/74f73ab77a94ecd285d587b7b3532443deda07b4))
* fire local `SystemInfo` events every second ([#2454](https://github.com/apify/crawlee/issues/2454)) ([1fa9a66](https://github.com/apify/crawlee/commit/1fa9a66388846505f84dcdea0393e7eaaebf84c3))
* use createSessionFunction when loading Session from persisted state ([#2444](https://github.com/apify/crawlee/issues/2444)) ([3c56b4c](https://github.com/apify/crawlee/commit/3c56b4ca1efe327138aeb32c39dfd9dd67b6aceb))
* do not drop statistics on migration/resurrection/resume ([#2462](https://github.com/apify/crawlee/issues/2462)) ([8ce7dd4](https://github.com/apify/crawlee/commit/8ce7dd4ae6a3718dac95e784a53bd5661c827edc))
* double tier decrement in tiered proxy ([#2468](https://github.com/apify/crawlee/issues/2468)) ([3a8204b](https://github.com/apify/crawlee/commit/3a8204ba417936570ec5569dc4e4eceed79939c1))
* Fixed double extension for screenshots ([#2419](https://github.com/apify/crawlee/issues/2419)) ([e8b39c4](https://github.com/apify/crawlee/commit/e8b39c41764726280c995e52fa7d79a9240d993e)), closes [#1980](https://github.com/apify/crawlee/issues/1980)
* malformed sitemap url when sitemap index child contains querystring ([#2430](https://github.com/apify/crawlee/issues/2430)) ([e4cd41c](https://github.com/apify/crawlee/commit/e4cd41c49999af270fbe2476a61d92c8e3502463))
* return true when robots.isAllowed returns undefined ([#2439](https://github.com/apify/crawlee/issues/2439)) ([6f541f8](https://github.com/apify/crawlee/commit/6f541f8c4ea9b1e94eb506383019397676fd79fe)), closes [#2437](https://github.com/apify/crawlee/issues/2437)
* sitemap `content-type` check breaks on `content-type` parameters ([#2442](https://github.com/apify/crawlee/issues/2442)) ([db7d372](https://github.com/apify/crawlee/commit/db7d37256a49820e3e584165fff42377042ec258))


### Features

* add `FileDownload` "crawler" ([#2435](https://github.com/apify/crawlee/issues/2435)) ([d73756b](https://github.com/apify/crawlee/commit/d73756bb225d9ed8f58cf0a3b2e0ce96f6188863))
* implement ErrorSnapshotter for error context capture ([#2332](https://github.com/apify/crawlee/issues/2332)) ([e861dfd](https://github.com/apify/crawlee/commit/e861dfdb451ae32fb1e0c7749c6b59744654b303)), closes [#2280](https://github.com/apify/crawlee/issues/2280)
* make `RequestQueue` v2 the default queue, see more on [Apify blog](https://blog.apify.com/new-apify-request-queue/) ([#2390](https://github.com/apify/crawlee/issues/2390)) ([41ae8ab](https://github.com/apify/crawlee/commit/41ae8abec1da811ae0750ac2d298e77c1e3b7b55)), closes [#2388](https://github.com/apify/crawlee/issues/2388)


### Performance Improvements

* improve scaling based on memory ([#2459](https://github.com/apify/crawlee/issues/2459)) ([2d5d443](https://github.com/apify/crawlee/commit/2d5d443da5fa701b21aec003d4d84797882bc175))
* optimize `RequestList` memory footprint ([#2466](https://github.com/apify/crawlee/issues/2466)) ([12210bd](https://github.com/apify/crawlee/commit/12210bd191b50c76ecca23ea18f3deda7b1517c6))
* optimize adding large amount of requests via `crawler.addRequests()` ([#2456](https://github.com/apify/crawlee/issues/2456)) ([6da86a8](https://github.com/apify/crawlee/commit/6da86a85d848cd1cf860a28e5f077b8b14cdb213))





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)


### Bug Fixes

* break up growing stack in `AutoscaledPool.notify` ([#2422](https://github.com/apify/crawlee/issues/2422)) ([6f2e6b0](https://github.com/apify/crawlee/commit/6f2e6b0ccb404ae66be372e87d762eed67c053bb)), closes [#2421](https://github.com/apify/crawlee/issues/2421)
* don't call `notify` in `addRequests()` ([#2425](https://github.com/apify/crawlee/issues/2425)) ([c4d5446](https://github.com/apify/crawlee/commit/c4d54469120648a592b6898f849154fda60e3d59)), closes [#2421](https://github.com/apify/crawlee/issues/2421)


### Features

* **sitemap:** Support CDATA in sitemaps ([#2424](https://github.com/apify/crawlee/issues/2424)) ([635f046](https://github.com/apify/crawlee/commit/635f046b7933e0ad1b0ee627a22a9adaf21847d3))





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)


### Features

* `browserPerProxy` browser launch option ([#2418](https://github.com/apify/crawlee/issues/2418)) ([df57b29](https://github.com/apify/crawlee/commit/df57b2965ac8c8b3adf807e3bad8a649814fa213))





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)


### Bug Fixes

* include actual key in error message of KVS' `setValue` ([#2411](https://github.com/apify/crawlee/issues/2411)) ([9089bf1](https://github.com/apify/crawlee/commit/9089bf139b717fecc6e8220c65a4d389862bd073))
* notify autoscaled pool about newly added requests ([#2400](https://github.com/apify/crawlee/issues/2400)) ([a90177d](https://github.com/apify/crawlee/commit/a90177d5207794be1d6e401d746dd4c6e5961976))
* **puppeteer:** allow passing `networkidle` to `waitUntil` in `gotoExtended` ([#2399](https://github.com/apify/crawlee/issues/2399)) ([5d0030d](https://github.com/apify/crawlee/commit/5d0030d24858585715b0fac5568440f2b2346706)), closes [#2398](https://github.com/apify/crawlee/issues/2398)
* sitemaps support `application/xml` ([#2408](https://github.com/apify/crawlee/issues/2408)) ([cbcf47a](https://github.com/apify/crawlee/commit/cbcf47a7b991a8b88a6c2a46f3684444d776fcdd))


### Features

* `createAdaptivePlaywrightRouter` utility ([#2415](https://github.com/apify/crawlee/issues/2415)) ([cee4778](https://github.com/apify/crawlee/commit/cee477814e4901d025c5376205ad884c2fe08e0e)), closes [#2407](https://github.com/apify/crawlee/issues/2407)
* `tieredProxyUrls` for ProxyConfiguration ([#2348](https://github.com/apify/crawlee/issues/2348)) ([5408c7f](https://github.com/apify/crawlee/commit/5408c7f60a5bf4dbdba92f2d7440e0946b94ea6e))
* better `newUrlFunction` for ProxyConfiguration ([#2392](https://github.com/apify/crawlee/issues/2392)) ([330598b](https://github.com/apify/crawlee/commit/330598b348ad27bc7c73732294a14b655ccd3507)), closes [#2348](https://github.com/apify/crawlee/issues/2348) [#2065](https://github.com/apify/crawlee/issues/2065)
* expand #shadow-root elements automatically in `parseWithCheerio` helper ([#2396](https://github.com/apify/crawlee/issues/2396)) ([a05b3a9](https://github.com/apify/crawlee/commit/a05b3a93a9b57926b353df0e79d846b5024c42ac))





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)


### Bug Fixes

* **core:** solve possible dead locks in `RequestQueueV2` ([#2376](https://github.com/apify/crawlee/issues/2376)) ([ffba095](https://github.com/apify/crawlee/commit/ffba095c8a74075901268cc49d970af4271d7abf))
* correctly report gzip decompression errors ([#2368](https://github.com/apify/crawlee/issues/2368)) ([84a2f17](https://github.com/apify/crawlee/commit/84a2f1733033bf247b2cede3f1728e75bf2c8ff9))
* fix detection of older puppeteer versions ([890669b](https://github.com/apify/crawlee/commit/890669b0b3eef94d00ad69aa022e13b3109a660c)), closes [#2370](https://github.com/apify/crawlee/issues/2370)
* **puppeteer:** improve detection of older versions ([98d4e86](https://github.com/apify/crawlee/commit/98d4e8664a54c1a134446a1b6ab9042d14ed8629))
* use 0 (number) instead of false as default for sessionRotationCount ([#2372](https://github.com/apify/crawlee/issues/2372)) ([667a3e7](https://github.com/apify/crawlee/commit/667a3e7a2be31abb94adbdb6119c4a8f3a751d69))


### Features

* implement global storage access checking and use it to prevent unwanted side effects in adaptive crawler ([#2371](https://github.com/apify/crawlee/issues/2371)) ([fb3b7da](https://github.com/apify/crawlee/commit/fb3b7da402522ddff8c7394ac1253ba8aeac984c)), closes [#2364](https://github.com/apify/crawlee/issues/2364)





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)


### Bug Fixes

* fix crawling context type in `router.addHandler()` ([#2355](https://github.com/apify/crawlee/issues/2355)) ([d73c202](https://github.com/apify/crawlee/commit/d73c20240586aeeddaea99cd157771a01b61d917))





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)


### Bug Fixes

* `createRequests` works correctly with `exclude` (and nothing else) ([#2321](https://github.com/apify/crawlee/issues/2321)) ([048db09](https://github.com/apify/crawlee/commit/048db0964a57ac570320ad495425733128235491))
* declare missing dependencies on `csv-stringify` and `fs-extra` ([#2326](https://github.com/apify/crawlee/issues/2326)) ([718959d](https://github.com/apify/crawlee/commit/718959dbbe1fa69f948d0b778d0f54d9c493ab25)), closes [/github.com/redabacha/crawlee/blob/2f05ed22b203f688095300400bb0e6d03a03283c/.eslintrc.json#L50](https://github.com//github.com/redabacha/crawlee/blob/2f05ed22b203f688095300400bb0e6d03a03283c/.eslintrc.json/issues/L50)
* **puppeteer:** add 'process' to the browser bound methods ([#2329](https://github.com/apify/crawlee/issues/2329)) ([2750ba6](https://github.com/apify/crawlee/commit/2750ba646ef3c1d51eacdd8e7d67be0e14fb2a97))
* **puppeteer:** replace `page.waitForTimeout()` with `sleep()` ([52d7219](https://github.com/apify/crawlee/commit/52d7219acdc19b34a727e5d26f7f9288d27ca57f)), closes [#2335](https://github.com/apify/crawlee/issues/2335)
* **puppeteer:** support `puppeteer@v22` ([#2337](https://github.com/apify/crawlee/issues/2337)) ([3cc360a](https://github.com/apify/crawlee/commit/3cc360a1ea94147133f9785d65834f360f7b42a7))


### Features

* `KeyValueStore.recordExists()` ([#2339](https://github.com/apify/crawlee/issues/2339)) ([8507a65](https://github.com/apify/crawlee/commit/8507a65d1ad079f64c752a6ddb1d8fac9b494228))
* accessing crawler state, key-value store and named datasets via crawling context ([#2283](https://github.com/apify/crawlee/issues/2283)) ([58dd5fc](https://github.com/apify/crawlee/commit/58dd5fcc25f31bb066402c46e48a9e5e91efd5c5))
* adaptive playwright crawler ([#2316](https://github.com/apify/crawlee/issues/2316)) ([8e4218a](https://github.com/apify/crawlee/commit/8e4218ada03cf485751def46f8c465b2d2a825c7))
* add Sitemap.tryCommonNames to check well known sitemap locations ([#2311](https://github.com/apify/crawlee/issues/2311)) ([85589f1](https://github.com/apify/crawlee/commit/85589f167196ac49c0cc10664ab3e9e5595208ed)), closes [#2307](https://github.com/apify/crawlee/issues/2307)
* **ci:** snapshot docs automatically on minor/major publish ([#2344](https://github.com/apify/crawlee/issues/2344)) ([092f51e](https://github.com/apify/crawlee/commit/092f51e8e85d22953686897d7508e9c0c9af08ad))
* **core:** add `userAgent` parameter to `RobotsFile.isAllowed()` + `RobotsFile.from()` helper ([#2338](https://github.com/apify/crawlee/issues/2338)) ([343c159](https://github.com/apify/crawlee/commit/343c159f20546a2006db33da4674e6ffd77db572))
* Support plain-text sitemap files (sitemap.txt) ([#2315](https://github.com/apify/crawlee/issues/2315)) ([0bee7da](https://github.com/apify/crawlee/commit/0bee7daf9509fe61c8d83799e706f0bb030257ec))





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)


### Bug Fixes

* **enqueueLinks:** filter out empty/nullish globs ([#2286](https://github.com/apify/crawlee/issues/2286)) ([84319b3](https://github.com/apify/crawlee/commit/84319b39efb5a921d0d5ec785db0147ec47f1243))
* pass on an invisible CF turnstile ([#2277](https://github.com/apify/crawlee/issues/2277)) ([d8734e7](https://github.com/apify/crawlee/commit/d8734e765238115d9cba6dda9c649ad8573890d8)), closes [#2256](https://github.com/apify/crawlee/issues/2256)





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)


### Bug Fixes

* **RequestQueue:** always clear locks when a request is reclaimed ([#2263](https://github.com/apify/crawlee/issues/2263)) ([0fafe29](https://github.com/apify/crawlee/commit/0fafe290103655d450c61da78522491efde8a866)), closes [#2262](https://github.com/apify/crawlee/issues/2262)





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)


### Bug Fixes

* ES2022 build compatibility and move to NodeNext for module ([#2258](https://github.com/apify/crawlee/issues/2258)) ([7fe1e68](https://github.com/apify/crawlee/commit/7fe1e685904660c8446aafdf739fd1212684b48c)), closes [#2257](https://github.com/apify/crawlee/issues/2257)





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)


### Bug Fixes

* `retryOnBlocked` doesn't override the blocked HTTP codes ([#2243](https://github.com/apify/crawlee/issues/2243)) ([81672c3](https://github.com/apify/crawlee/commit/81672c3d1db1dcdcffb868de5740addff82cf112))
* **browser-pool:** respect user options before assigning fingerprints ([#2190](https://github.com/apify/crawlee/issues/2190)) ([f050776](https://github.com/apify/crawlee/commit/f050776a916a0530aca6727a447a49252e643417)), closes [#2164](https://github.com/apify/crawlee/issues/2164)
* filter out empty globs ([#2205](https://github.com/apify/crawlee/issues/2205)) ([41322ab](https://github.com/apify/crawlee/commit/41322ab32d7db7baf61638d00fd7eaec9e5330f1)), closes [#2200](https://github.com/apify/crawlee/issues/2200)
* make CLI work on Windows too with `--no-purge` ([#2244](https://github.com/apify/crawlee/issues/2244)) ([83f3179](https://github.com/apify/crawlee/commit/83f3179d6963dbaca4232d866356cc766db11dd8))
* make SessionPool queue up getSession calls to prevent overruns ([#2239](https://github.com/apify/crawlee/issues/2239)) ([0f5665c](https://github.com/apify/crawlee/commit/0f5665c473371bff5a5d3abee3c3a9d23f2aeb23)), closes [#1667](https://github.com/apify/crawlee/issues/1667)
* **MemoryStorage:** lock request JSON file when reading to support multiple process crawling ([#2215](https://github.com/apify/crawlee/issues/2215)) ([eb84ce9](https://github.com/apify/crawlee/commit/eb84ce9ce5540b72d5799b1f66c80938d57bc1cc))


### Features

* allow configuring crawler statistics ([#2213](https://github.com/apify/crawlee/issues/2213)) ([9fd60e4](https://github.com/apify/crawlee/commit/9fd60e4036dce720c71f2d169a8eccbc4c813a96)), closes [#1789](https://github.com/apify/crawlee/issues/1789)
* check enqueue link strategy post redirect ([#2238](https://github.com/apify/crawlee/issues/2238)) ([3c5f9d6](https://github.com/apify/crawlee/commit/3c5f9d6056158e042e12d75b2b1b21ef6c32e618)), closes [#2173](https://github.com/apify/crawlee/issues/2173)
* log cause with `retryOnBlocked` ([#2252](https://github.com/apify/crawlee/issues/2252)) ([e19a773](https://github.com/apify/crawlee/commit/e19a773693cfc5e65c1e2321bfc8b73c9844ea8b)), closes [#2249](https://github.com/apify/crawlee/issues/2249)
* robots.txt and sitemap.xml utils ([#2214](https://github.com/apify/crawlee/issues/2214)) ([fdfec4f](https://github.com/apify/crawlee/commit/fdfec4f4d0a0f925b49015d2d63932c4a82555ba)), closes [#2187](https://github.com/apify/crawlee/issues/2187)





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)


### Bug Fixes

* prevent race condition in KeyValueStore.getAutoSavedValue() ([#2193](https://github.com/apify/crawlee/issues/2193)) ([e340e2b](https://github.com/apify/crawlee/commit/e340e2b8764968d22a22bd67769676b9f2f1a2fb))





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)


### Bug Fixes

* **ts:** ignore import errors for `got-scraping` ([012fc9e](https://github.com/apify/crawlee/commit/012fc9eaf0fef886aac4fdde1f3061147fdc28b1))
* **ts:** specify type explicitly for logger ([aec3550](https://github.com/apify/crawlee/commit/aec355022eb13f2624eeba20aeeb42dc0ad8365c))


### Features

* **puppeteer:** enable `new` headless mode ([#1910](https://github.com/apify/crawlee/issues/1910)) ([7fc999c](https://github.com/apify/crawlee/commit/7fc999cf4658ca69b97f16d434444081998470f4))





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)


### Bug Fixes

* add `skipNavigation` option to `enqueueLinks` ([#2153](https://github.com/apify/crawlee/issues/2153)) ([118515d](https://github.com/apify/crawlee/commit/118515d2ba534b99be2f23436f6abe41d66a8e07))
* **BrowserPool:** ignore `--no-sandbox` flag for webkit launcher ([#2148](https://github.com/apify/crawlee/issues/2148)) ([1eb2f08](https://github.com/apify/crawlee/commit/1eb2f08a3cdead5dd21ffde4162d403175a4594c)), closes [#1797](https://github.com/apify/crawlee/issues/1797)
* **core:** respect some advanced options for `RequestList.open()` + improve docs ([#2158](https://github.com/apify/crawlee/issues/2158)) ([c5a1b07](https://github.com/apify/crawlee/commit/c5a1b07ad62957fbe2cf90938d1f27b1ca54534a))
* declare missing dependency on got-scraping in the core package ([cd2fd4d](https://github.com/apify/crawlee/commit/cd2fd4d584c3c23ea4f74c9b2f363a55200594c9))
* e2e cheerio-throw-on-ssl-errors ([#2154](https://github.com/apify/crawlee/issues/2154)) ([f2d333d](https://github.com/apify/crawlee/commit/f2d333de6c8b1679f534bb7b32257f079e55ccb9))
* provide more detailed error messages for browser launch errors ([#2157](https://github.com/apify/crawlee/issues/2157)) ([f188ebe](https://github.com/apify/crawlee/commit/f188ebe0b4ae7594225ef37d8160d175d4535ccd))
* retry incorrect Content-Type when response has blocked status code ([#2176](https://github.com/apify/crawlee/issues/2176)) ([b54fb8b](https://github.com/apify/crawlee/commit/b54fb8bb7bc3575195ee676d21e5feb8f898ef47)), closes [#1994](https://github.com/apify/crawlee/issues/1994)


### Features

* **core:** add `crawler.exportData()` helper ([#2166](https://github.com/apify/crawlee/issues/2166)) ([c8c09a5](https://github.com/apify/crawlee/commit/c8c09a54a712689969ff1f6bddf70f12a2a22670))
* got-scraping v4 ([#2110](https://github.com/apify/crawlee/issues/2110)) ([2f05ed2](https://github.com/apify/crawlee/commit/2f05ed22b203f688095300400bb0e6d03a03283c))





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)


### Bug Fixes

* **MemoryStorage:** ignore invalid files for request queues ([#2132](https://github.com/apify/crawlee/issues/2132)) ([fa58581](https://github.com/apify/crawlee/commit/fa58581b530ef3ad89bdd71403df2d2e4f06c59f)), closes [#1985](https://github.com/apify/crawlee/issues/1985)
* refactor `extractUrls` to split the text line by line first ([#2122](https://github.com/apify/crawlee/issues/2122)) ([7265cd7](https://github.com/apify/crawlee/commit/7265cd7148bb4889d60434d671f153387fb5a4dd))





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)


### Bug Fixes

* add warning when we detect use of RL and RQ, but RQ is not provided explicitly ([#2115](https://github.com/apify/crawlee/issues/2115)) ([6fb1c55](https://github.com/apify/crawlee/commit/6fb1c5568a0bf3b6fa38045161866a32b13310ca)), closes [#1773](https://github.com/apify/crawlee/issues/1773)
* ensure the status message cannot stuck the crawler ([#2114](https://github.com/apify/crawlee/issues/2114)) ([9034f08](https://github.com/apify/crawlee/commit/9034f08106f53a70205695076e874f04f632c5bb))
* RQ request count is consistent after migration ([#2116](https://github.com/apify/crawlee/issues/2116)) ([9ab8c18](https://github.com/apify/crawlee/commit/9ab8c1874f52acc3f0337fdabd36321d0fb40b86)), closes [#1855](https://github.com/apify/crawlee/issues/1855) [#1855](https://github.com/apify/crawlee/issues/1855)





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)


### Bug Fixes

* **types:** re-export RequestQueueOptions as an alias to RequestProviderOptions ([#2109](https://github.com/apify/crawlee/issues/2109)) ([0900f76](https://github.com/apify/crawlee/commit/0900f76742475c19a777733462e38c5a3a9b86b7))


### Features

* add incapsula iframe selector to the blocked list ([#2111](https://github.com/apify/crawlee/issues/2111)) ([2b17d8a](https://github.com/apify/crawlee/commit/2b17d8a797dec2824a0063792aa7bd3fce8dccae)), closes [apify/store-website-content-crawler#154](https://github.com/apify/store-website-content-crawler/issues/154)





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)


### Bug Fixes

* allow to use any version of puppeteer or playwright ([#2102](https://github.com/apify/crawlee/issues/2102)) ([0cafceb](https://github.com/apify/crawlee/commit/0cafceb2966d430dd1b2a1b619fe66da1c951f4c)), closes [#2101](https://github.com/apify/crawlee/issues/2101)
* session pool leaks memory on multiple crawler runs ([#2083](https://github.com/apify/crawlee/issues/2083)) ([b96582a](https://github.com/apify/crawlee/commit/b96582a200e25ec11124da1f7f84a2b16b64d133)), closes [#2074](https://github.com/apify/crawlee/issues/2074) [#2031](https://github.com/apify/crawlee/issues/2031)
* **templates:** install browsers on postinstall for playwright ([#2104](https://github.com/apify/crawlee/issues/2104)) ([323768b](https://github.com/apify/crawlee/commit/323768bf335000ae2a23eaa903612cbdd73aaf0a))
* **types:** make return type of RequestProvider.open and RequestQueue(v2).open strict and accurate ([#2096](https://github.com/apify/crawlee/issues/2096)) ([dfaddb9](https://github.com/apify/crawlee/commit/dfaddb920d9772985e0b54e0ce029cc7d99b1efa))


### Features

* Request Queue v2 ([#1975](https://github.com/apify/crawlee/issues/1975)) ([70a77ee](https://github.com/apify/crawlee/commit/70a77ee15f984e9ae67cd584fc58ace7e55346db)), closes [#1365](https://github.com/apify/crawlee/issues/1365)





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)


### Bug Fixes

* **core:** allow explicit calls to `purgeDefaultStorage` to wipe the storage on each call ([#2060](https://github.com/apify/crawlee/issues/2060)) ([4831f07](https://github.com/apify/crawlee/commit/4831f073e5639fdfb058588bc23c4b673be70929))
* various helpers opening KVS now respect Configuration ([#2071](https://github.com/apify/crawlee/issues/2071)) ([59dbb16](https://github.com/apify/crawlee/commit/59dbb164699774e5a6718e98d0a4e8f630f35323))


### Features

* remove side effect from the deprecated error context augmentation ([#2069](https://github.com/apify/crawlee/issues/2069)) ([f9fb5c4](https://github.com/apify/crawlee/commit/f9fb5c42ecb14f8d0845a15982d204bd2b5b228f))





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)


### Bug Fixes

* **browser-pool:** improve error handling when browser is not found ([#2050](https://github.com/apify/crawlee/issues/2050)) ([282527f](https://github.com/apify/crawlee/commit/282527f31bb366a4e52463212f652dcf6679b6c3)), closes [#1459](https://github.com/apify/crawlee/issues/1459)
* clean up `inProgress` cache when delaying requests via `sameDomainDelaySecs` ([#2045](https://github.com/apify/crawlee/issues/2045)) ([f63ccc0](https://github.com/apify/crawlee/commit/f63ccc018c9e9046531287c47d11283a8e71a6ad))
* crawler instances with different StorageClients do not affect each other ([#2056](https://github.com/apify/crawlee/issues/2056)) ([3f4c863](https://github.com/apify/crawlee/commit/3f4c86352bdbad1c6a8dd10a2c49a1889ca206fa))
* pin all internal dependencies ([#2041](https://github.com/apify/crawlee/issues/2041)) ([d6f2b17](https://github.com/apify/crawlee/commit/d6f2b172d4a6776137c7893ca798d5b4a9408e79)), closes [#2040](https://github.com/apify/crawlee/issues/2040)
* respect current config when creating implicit `RequestQueue` instance ([845141d](https://github.com/apify/crawlee/commit/845141d921c10dd5fb121a499bb1b24f5eb3ff04)), closes [#2043](https://github.com/apify/crawlee/issues/2043)


### Features

* **core:** add default dataset helpers to `BasicCrawler` ([#2057](https://github.com/apify/crawlee/issues/2057)) ([e2a7544](https://github.com/apify/crawlee/commit/e2a7544ddf775db023ca25553d21cb73484fcd8c))





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)


### Bug Fixes

* make the `Request` constructor options typesafe ([#2034](https://github.com/apify/crawlee/issues/2034)) ([75e7d65](https://github.com/apify/crawlee/commit/75e7d6554a1875e80e5c54f3877bb6e3daf6cdd7))
* pin `@crawlee/*` packages versions in `crawlee` metapackage ([#2040](https://github.com/apify/crawlee/issues/2040)) ([61f91c7](https://github.com/apify/crawlee/commit/61f91c79cad38ed4415f736c4e706f27150db8ba)), closes [/github.com/apify/crawlee/pull/2002#issuecomment-1680091061](https://github.com//github.com/apify/crawlee/pull/2002/issues/issuecomment-1680091061)
* support `DELETE` requests in `HttpCrawler` ([#2039](https://github.com/apify/crawlee/issues/2039)) ([7ea5c41](https://github.com/apify/crawlee/commit/7ea5c4185b169ec933dcd8df2e85824a7e452913)), closes [#1658](https://github.com/apify/crawlee/issues/1658)


### Features

* Add options for custom HTTP error status codes ([#2035](https://github.com/apify/crawlee/issues/2035)) ([b50ef1a](https://github.com/apify/crawlee/commit/b50ef1ad51d6d7c7a71e7f40efdb2b1ef0f09291)), closes [#1711](https://github.com/apify/crawlee/issues/1711)





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)


### Bug Fixes

* add `Request.maxRetries` to the `RequestOptions` interface ([#2024](https://github.com/apify/crawlee/issues/2024)) ([6433821](https://github.com/apify/crawlee/commit/6433821a59538b1f1cb4f29addd83a259ddda74f))
* log original error message on session rotation ([#2022](https://github.com/apify/crawlee/issues/2022)) ([8a11ffb](https://github.com/apify/crawlee/commit/8a11ffbdaef6b2fe8603aac570c3038f84c2f203))


### Features

* exceeding maxSessionRotations calls failedRequestHandler ([#2029](https://github.com/apify/crawlee/issues/2029)) ([b1cb108](https://github.com/apify/crawlee/commit/b1cb108882ab28d956adfc3d77ba9813507823f6)), closes [#2028](https://github.com/apify/crawlee/issues/2028)





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Bug Fixes

* cleanup worker stuff from memory storage to fix `vitest` ([#2004](https://github.com/apify/crawlee/issues/2004)) ([d2e098c](https://github.com/apify/crawlee/commit/d2e098cab62c700a5c58fcf43a5bcf9f492d71ec)), closes [#1999](https://github.com/apify/crawlee/issues/1999)
* **core:** add requests from URL list (`requestsFromUrl`) to the queue in batches ([418fbf8](https://github.com/apify/crawlee/commit/418fbf89d8680f8c460e37cfbf3e521f45770eb2)), closes [#1995](https://github.com/apify/crawlee/issues/1995)
* **core:** support relative links in `enqueueLinks` explicitly provided via `urls` option ([#2014](https://github.com/apify/crawlee/issues/2014)) ([cbd9d08](https://github.com/apify/crawlee/commit/cbd9d08065694b8c86e32c773875cecd41e5fcc9)), closes [#2005](https://github.com/apify/crawlee/issues/2005)


### Features

* add `closeCookieModals` context helper for Playwright and Puppeteer ([#1927](https://github.com/apify/crawlee/issues/1927)) ([98d93bb](https://github.com/apify/crawlee/commit/98d93bb6713ec219baa83db2ad2cd1d7621a3339))
* add support for `sameDomainDelay` ([#2003](https://github.com/apify/crawlee/issues/2003)) ([e796883](https://github.com/apify/crawlee/commit/e79688324790e5d07fc11192769cf051617e96e4)), closes [#1993](https://github.com/apify/crawlee/issues/1993)
* **basic-crawler:** allow configuring the automatic status message ([#2001](https://github.com/apify/crawlee/issues/2001)) ([3eb4e4c](https://github.com/apify/crawlee/commit/3eb4e4c558b4bc0673fbff75b1db19c46004a1da))
* **core:** use `RequestQueue.addBatchedRequests()` in `enqueueLinks` helper ([4d61ca9](https://github.com/apify/crawlee/commit/4d61ca934072f8bbb680c842d8b1c9a4452ee73a)), closes [#1995](https://github.com/apify/crawlee/issues/1995)
* retire session on proxy error ([#2002](https://github.com/apify/crawlee/issues/2002)) ([8c0928b](https://github.com/apify/crawlee/commit/8c0928b24ceabefc454f8114ac30a27023709010)), closes [#1912](https://github.com/apify/crawlee/issues/1912)





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)


### Bug Fixes

* **basic-crawler:** limit `internalTimeoutMillis` in addition to `requestHandlerTimeoutMillis` ([#1981](https://github.com/apify/crawlee/issues/1981)) ([8122622](https://github.com/apify/crawlee/commit/8122622c3054a0e0e0c1869ba462276cbead8090)), closes [#1766](https://github.com/apify/crawlee/issues/1766)


### Features

* **core:** add `RequestQueue.addRequestsBatched()` that is non-blocking ([#1996](https://github.com/apify/crawlee/issues/1996)) ([c85485d](https://github.com/apify/crawlee/commit/c85485d6ca2bb61cfebb24a2ad99e0b3ba5c069b)), closes [#1995](https://github.com/apify/crawlee/issues/1995)
* retryOnBlocked detects blocked webpage ([#1956](https://github.com/apify/crawlee/issues/1956)) ([766fa9b](https://github.com/apify/crawlee/commit/766fa9b88029e9243a7427075384c1abe85c70c8))





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)


### Bug Fixes

* **http-crawler:** replace `IncomingMessage` with `PlainResponse` for context's `response` ([#1973](https://github.com/apify/crawlee/issues/1973)) ([2a1cc7f](https://github.com/apify/crawlee/commit/2a1cc7f4f87f0b1c657759076a236a8f8d9b76ba)), closes [#1964](https://github.com/apify/crawlee/issues/1964)


### Features

* **jsdom,linkedom:** Expose document to crawler router context ([#1950](https://github.com/apify/crawlee/issues/1950)) ([4536dc2](https://github.com/apify/crawlee/commit/4536dc2900ee6d0acb562583ed8fca183df28e39))





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)


### Bug Fixes

* respect `<base>` when enqueuing ([#1936](https://github.com/apify/crawlee/issues/1936)) ([aeef572](https://github.com/apify/crawlee/commit/aeef57231c84671374ed0309b7b95fa9ce9a6e8b))
* stop lerna from overwriting the copy.ts results ([#1946](https://github.com/apify/crawlee/issues/1946)) ([69bed40](https://github.com/apify/crawlee/commit/69bed4033eb1550fe1d0c9713b70f9527bf1bb51))


### Features

* add LinkeDOMCrawler ([#1907](https://github.com/apify/crawlee/issues/1907)) ([1c69560](https://github.com/apify/crawlee/commit/1c69560fe7ef45097e6be1037b79a84eb9a06337)), closes [/github.com/apify/crawlee/pull/1890#issuecomment-1533271694](https://github.com//github.com/apify/crawlee/pull/1890/issues/issuecomment-1533271694)
* infiniteScroll has maxScrollHeight limit ([#1945](https://github.com/apify/crawlee/issues/1945)) ([44997bb](https://github.com/apify/crawlee/commit/44997bba5bbf33ddb7dbac2f3e26d4bee60d4f47))





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)


### Bug Fixes

* **MemoryStorage:** handle EXDEV errors when purging storages ([#1932](https://github.com/apify/crawlee/issues/1932)) ([e656050](https://github.com/apify/crawlee/commit/e6560507243f5e2d0b126160616573f13e5998e1))
* set status message every 5 seconds and log it via debug level ([#1918](https://github.com/apify/crawlee/issues/1918)) ([32aede6](https://github.com/apify/crawlee/commit/32aede6bbaa25b402e6e9cee9d3aa44722b1cfd0))


### Features

* add support for `requestsFromUrl` to `RequestQueue` ([#1917](https://github.com/apify/crawlee/issues/1917)) ([7f2557c](https://github.com/apify/crawlee/commit/7f2557cdbbdee177db7c5970ae5a4881b7bc9b35))
* **core:** add `Request.maxRetries` to allow overriding the `maxRequestRetries` ([#1925](https://github.com/apify/crawlee/issues/1925)) ([c5592db](https://github.com/apify/crawlee/commit/c5592db0f8094de27c46ad993bea2c1ab1f61385))





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)


### Bug Fixes

* **MemoryStorage:** cache requests in `RequestQueue` ([#1899](https://github.com/apify/crawlee/issues/1899)) ([063dcd1](https://github.com/apify/crawlee/commit/063dcd1c9e6652cd316cc0e8c4f4e4bbb70c246e))
* respect config object when creating `SessionPool` ([#1881](https://github.com/apify/crawlee/issues/1881)) ([db069df](https://github.com/apify/crawlee/commit/db069df80bc183c6b861c9ac82f1e278e57ea92b))


### Features

* allow running single crawler instance multiple times ([#1844](https://github.com/apify/crawlee/issues/1844)) ([9e6eb1e](https://github.com/apify/crawlee/commit/9e6eb1e32f582a8837311aac12cc1d657432f3fa)), closes [#765](https://github.com/apify/crawlee/issues/765)
* **HttpCrawler:** add `parseWithCheerio` helper to `HttpCrawler` ([#1906](https://github.com/apify/crawlee/issues/1906)) ([ff5f76f](https://github.com/apify/crawlee/commit/ff5f76f9336c47c555c28038cdc72dc650bb5065))
* **router:** allow inline router definition ([#1877](https://github.com/apify/crawlee/issues/1877)) ([2d241c9](https://github.com/apify/crawlee/commit/2d241c9f88964ebd41a181069c378b6b7b5bf262))
* RQv2 memory storage support ([#1874](https://github.com/apify/crawlee/issues/1874)) ([049486b](https://github.com/apify/crawlee/commit/049486b772cc2accd2d2d226d8c8726e5ab933a9))
* support alternate storage clients when opening storages ([#1901](https://github.com/apify/crawlee/issues/1901)) ([661e550](https://github.com/apify/crawlee/commit/661e550dcf3609b75e2d7bc225c2f6914f45c93e))





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)


### Bug Fixes

* infiniteScroll() not working in Firefox ([#1826](https://github.com/apify/crawlee/issues/1826)) ([4286c5d](https://github.com/apify/crawlee/commit/4286c5d29b94aec3f4d3835bbf36b7fafcaec8f0)), closes [#1821](https://github.com/apify/crawlee/issues/1821)
* **jsdom:** add timeout to the window.load wait when `runScripts` are enabled ([806de31](https://github.com/apify/crawlee/commit/806de31222e138ef2d8e2706536a7288423be3d4))
* **jsdom:** delay closing of the window and add some polyfills ([2e81618](https://github.com/apify/crawlee/commit/2e81618afb5f3890495e3e5fcfa037eb3319edc9))
* **jsdom:** use no-op `enqueueLinks` in http crawlers when parsing fails ([fd35270](https://github.com/apify/crawlee/commit/fd35270e7da67a77eb60108e19294f0fd2016706))
* **MemoryStorage:** handling of readable streams for key-value stores when setting records ([#1852](https://github.com/apify/crawlee/issues/1852)) ([a5ee37d](https://github.com/apify/crawlee/commit/a5ee37d7e245f004785fc03220e37aeafdfa0e81)), closes [#1843](https://github.com/apify/crawlee/issues/1843)
* start status message logger after the crawl actually starts ([5d1df7a](https://github.com/apify/crawlee/commit/5d1df7aae00d0d6ca29338723f92b77cff667354))
* status message - total requests ([#1842](https://github.com/apify/crawlee/issues/1842)) ([710f734](https://github.com/apify/crawlee/commit/710f7347623619057e99abf539f0ccf78de41bbc))
* **Storage:** queue up opening storages to prevent issues in concurrent calls ([#1865](https://github.com/apify/crawlee/issues/1865)) ([044c740](https://github.com/apify/crawlee/commit/044c740101dd0acd2248dee3702aec769ce0c892))
* **templates:** added missing '@types/node' peer dependency ([#1860](https://github.com/apify/crawlee/issues/1860)) ([d37a7e2](https://github.com/apify/crawlee/commit/d37a7e2a068809df877dfd239f2500bce788eaf4))
* try to detect stuck request queue and fix its state ([#1837](https://github.com/apify/crawlee/issues/1837)) ([95a9f94](https://github.com/apify/crawlee/commit/95a9f941836c020a3223fd309f11cff58bc50624))


### Features

* add `parseWithCheerio` context helper to cheerio crawler ([b336a73](https://github.com/apify/crawlee/commit/b336a739117a6e4180492ec9915ddce128376a2c))
* **jsdom:** add `parseWithCheerio` context helper ([c8f0796](https://github.com/apify/crawlee/commit/c8f0796aebc0dfa6e6d04740a0bb7d8ddd5b2d96))





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)


### Bug Fixes

* add `proxyUrl` to `DownloadListOfUrlsOptions` ([779be1e](https://github.com/apify/crawlee/commit/779be1e4f29dff191d02e623eefb1bd5650c14ad)), closes [#1780](https://github.com/apify/crawlee/issues/1780)
* **CheerioCrawler:** pass ixXml down to response parser ([#1807](https://github.com/apify/crawlee/issues/1807)) ([af7a5c4](https://github.com/apify/crawlee/commit/af7a5c4efa94a53e5bdfeca340a9d7223d7dfda4)), closes [#1794](https://github.com/apify/crawlee/issues/1794)
* ignore invalid URLs in `enqueueLinks` in browser crawlers ([#1803](https://github.com/apify/crawlee/issues/1803)) ([5ac336c](https://github.com/apify/crawlee/commit/5ac336c5b83b212fd6281659b8ceee091e259ff1))
* **MemoryStorage:** request queues race conditions causing crashes ([#1806](https://github.com/apify/crawlee/issues/1806)) ([083a9db](https://github.com/apify/crawlee/commit/083a9db9ebcddd3fa886631234c790d4c5bcdf86)), closes [#1792](https://github.com/apify/crawlee/issues/1792)
* **MemoryStorage:** RequestQueue should respect `forefront` ([#1816](https://github.com/apify/crawlee/issues/1816)) ([b68e86a](https://github.com/apify/crawlee/commit/b68e86a97954bcbe30fde802fed5f263016fffe2)), closes [#1787](https://github.com/apify/crawlee/issues/1787)
* **MemoryStorage:** RequestQueue#handledRequestCount should update ([#1817](https://github.com/apify/crawlee/issues/1817)) ([a775e4a](https://github.com/apify/crawlee/commit/a775e4afea20d0b31492f44b90f61b6a903491b6)), closes [#1764](https://github.com/apify/crawlee/issues/1764)


### Features

* add basic support for `setStatusMessage` ([#1790](https://github.com/apify/crawlee/issues/1790)) ([c318980](https://github.com/apify/crawlee/commit/c318980ec11d211b1a5c9e6bdbe76198c5d895be))
* **core:** add `exclude` option to `enqueueLinks` ([#1786](https://github.com/apify/crawlee/issues/1786)) ([2e833dc](https://github.com/apify/crawlee/commit/2e833dc4b0b82bb6741aa683f3fcba05244427df)), closes [#1785](https://github.com/apify/crawlee/issues/1785)
* move the status message implementation to Crawlee, noop in storage ([#1808](https://github.com/apify/crawlee/issues/1808)) ([99c3fdc](https://github.com/apify/crawlee/commit/99c3fdc18030b7898e6b6d149d6d94fab7881f09))





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)


### Bug Fixes

* **MemoryStorage:** request queues saved in the wrong place ([#1779](https://github.com/apify/crawlee/issues/1779)) ([19409db](https://github.com/apify/crawlee/commit/19409dbd614560a73c97ef6e00997e482573d2ff))





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)


### Bug Fixes

* add `QueueOperationInfo` export to the core package ([5ec6c24](https://github.com/apify/crawlee/commit/5ec6c24ba31c11c0ff4db49a6461f112a70071b3))





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Bug Fixes

* allow `userData` option in `enqueueLinksByClickingElements` ([#1749](https://github.com/apify/crawlee/issues/1749)) ([736f85d](https://github.com/apify/crawlee/commit/736f85d4a3b99a06d0f99f91e33e71976a9458a3)), closes [#1617](https://github.com/apify/crawlee/issues/1617)
* clone `request.userData` when creating new request object ([#1728](https://github.com/apify/crawlee/issues/1728)) ([222ef59](https://github.com/apify/crawlee/commit/222ef59b646740ae46be011ea0bc3d11c51a553e)), closes [#1725](https://github.com/apify/crawlee/issues/1725)
* Correctly compute `pendingRequestCount` in request queue ([#1765](https://github.com/apify/crawlee/issues/1765)) ([946535f](https://github.com/apify/crawlee/commit/946535f2338086e13c71ff70129e7a1f6bfd275d)), closes [/github.com/apify/crawlee/blob/master/packages/memory-storage/src/resource-clients/request-queue.ts#L291-L298](https://github.com//github.com/apify/crawlee/blob/master/packages/memory-storage/src/resource-clients/request-queue.ts/issues/L291-L298)
* declare missing dependency on `tslib` ([27e96c8](https://github.com/apify/crawlee/commit/27e96c80c26e7fc31809a4b518d699573cb8c662)), closes [#1747](https://github.com/apify/crawlee/issues/1747)
* ensure CrawlingContext interface is inferred correctly in route handlers ([aa84633](https://github.com/apify/crawlee/commit/aa84633b1a2007c2e91bf012e944433b21243f2e))
* **KeyValueStore:** big buffers should not crash ([#1734](https://github.com/apify/crawlee/issues/1734)) ([2f682f7](https://github.com/apify/crawlee/commit/2f682f7ddd189cad11a3f5e7655ac6243444ff74)), closes [#1732](https://github.com/apify/crawlee/issues/1732) [#1710](https://github.com/apify/crawlee/issues/1710)
* **memory-storage:** dont fail when storage already purged ([#1737](https://github.com/apify/crawlee/issues/1737)) ([8694027](https://github.com/apify/crawlee/commit/86940273dbac2d13294140962f816f66582684ff)), closes [#1736](https://github.com/apify/crawlee/issues/1736)
* update playwright to 1.29.2 and make peer dep. less strict ([#1735](https://github.com/apify/crawlee/issues/1735)) ([c654fcd](https://github.com/apify/crawlee/commit/c654fcdea06fb203b7952ed97650190cc0e74394)), closes [#1723](https://github.com/apify/crawlee/issues/1723)
* **utils:** add missing dependency on `ow` ([bf0e03c](https://github.com/apify/crawlee/commit/bf0e03cc6ddc103c9337de5cd8dce9bc86c369a3)), closes [#1716](https://github.com/apify/crawlee/issues/1716)


### Features

* add `forefront` option to all `enqueueLinks` variants ([#1760](https://github.com/apify/crawlee/issues/1760)) ([a01459d](https://github.com/apify/crawlee/commit/a01459dffb51162e676354f0aa4811a1d36affa9)), closes [#1483](https://github.com/apify/crawlee/issues/1483)
* **enqueueLinks:** add SameOrigin strategy and relax protocol matching for the other strategies ([#1748](https://github.com/apify/crawlee/issues/1748)) ([4ba982a](https://github.com/apify/crawlee/commit/4ba982a909a3c16004b24ef90c3da3ee4e075be0))
* **MemoryStorage:** read from fs if persistStorage is enabled, ram only otherwise ([#1761](https://github.com/apify/crawlee/issues/1761)) ([e903980](https://github.com/apify/crawlee/commit/e9039809a0c0af0bc086be1f1400d18aa45ae490))





## [3.1.4](https://github.com/apify/crawlee/compare/v3.1.3...v3.1.4) (2022-12-14)


### Bug Fixes

* session.markBad() on requestHandler error ([#1709](https://github.com/apify/crawlee/issues/1709)) ([e87eb1f](https://github.com/apify/crawlee/commit/e87eb1f2ccd9585f8d53cb03ec671cedf23a06b4)), closes [#1635](https://github.com/apify/crawlee/issues/1635) [/github.com/apify/crawlee/blob/5ff04faa85c3a6b6f02cd58a91b46b80610d8ae6/packages/browser-crawler/src/internals/browser-crawler.ts#L524](https://github.com//github.com/apify/crawlee/blob/5ff04faa85c3a6b6f02cd58a91b46b80610d8ae6/packages/browser-crawler/src/internals/browser-crawler.ts/issues/L524)





## [3.1.3](https://github.com/apify/crawlee/compare/v3.1.2...v3.1.3) (2022-12-07)


### Bug Fixes

* remove memory leaks from migration event handling ([#1679](https://github.com/apify/crawlee/issues/1679)) ([49bba25](https://github.com/apify/crawlee/commit/49bba252ebc348b61eac3895155361f7d394db36)), closes [#1670](https://github.com/apify/crawlee/issues/1670)


### Features

* always show error origin if inside the userland ([#1677](https://github.com/apify/crawlee/issues/1677)) ([bbe9045](https://github.com/apify/crawlee/commit/bbe9045d550f95138d570522f6f469eae2d146d0))
* hideInternalConsole in JSDOMCrawler ([#1707](https://github.com/apify/crawlee/issues/1707)) ([8975f90](https://github.com/apify/crawlee/commit/8975f9088cf4dd38629c21e21061616fc1e7b003))





## [3.1.2](https://github.com/apify/crawlee/compare/v3.1.1...v3.1.2) (2022-11-15)

### Bug Fixes

* injectJQuery in context does not survive navs ([#1661](https://github.com/apify/crawlee/issues/1661)) ([493a7cf](https://github.com/apify/crawlee/commit/493a7cff569cb12cfd9aa5e0f4fcb9de686eb41f))
* make router error message more helpful for undefined routes ([#1678](https://github.com/apify/crawlee/issues/1678)) ([ab359d8](https://github.com/apify/crawlee/commit/ab359d84f2ebdac69441ae84dcade1bca7714390))
* **MemoryStorage:** correctly respect the desc option ([#1666](https://github.com/apify/crawlee/issues/1666)) ([b5f37f6](https://github.com/apify/crawlee/commit/b5f37f66a50b2d546eca24a699cf92cb683b7026))
* requestHandlerTimeout timing ([#1660](https://github.com/apify/crawlee/issues/1660)) ([493ea0c](https://github.com/apify/crawlee/commit/493ea0ce80e55ece5a8881a6aea6674918873b35))
* shallow clone browserPoolOptions before normalization ([#1665](https://github.com/apify/crawlee/issues/1665)) ([22467ca](https://github.com/apify/crawlee/commit/22467ca81ad9464d528495333f62a60f2ea0487c))
* support headfull mode in playwright js project template ([ea2e61b](https://github.com/apify/crawlee/commit/ea2e61bc3bfcc9a895a89ad6db415a398bd3b7db))
* support headfull mode in puppeteer js project template ([e6aceb8](https://github.com/apify/crawlee/commit/e6aceb81ed0762f25dde66ff94ccdf8c1a619f7d))

### Features

* **jsdom-crawler:** add runScripts option ([#1668](https://github.com/apify/crawlee/issues/1668)) ([8ef90bc](https://github.com/apify/crawlee/commit/8ef90bc1c020ddee334dd9a9267f6b6298a27024))


## [3.1.1](https://github.com/apify/crawlee/compare/v3.1.0...v3.1.1) (2022-11-07)

### Bug Fixes

* `utils.playwright.blockRequests` warning message ([#1632](https://github.com/apify/crawlee/issues/1632)) ([76549eb](https://github.com/apify/crawlee/commit/76549eb250a39e961b7f567ad0610af136d1c79f))
* concurrency option override order ([#1649](https://github.com/apify/crawlee/issues/1649)) ([7bbad03](https://github.com/apify/crawlee/commit/7bbad0380cd6de3fdca79ba57e1fef1d22bd56f8))
* handle non-error objects thrown gracefully ([#1652](https://github.com/apify/crawlee/issues/1652)) ([c3a4e1a](https://github.com/apify/crawlee/commit/c3a4e1a9b7d0b80a8e889bdcb394fc0be3905c6f))
* mark session as bad on failed requests ([#1647](https://github.com/apify/crawlee/issues/1647)) ([445ae43](https://github.com/apify/crawlee/commit/445ae4321816bc418a83c02fb52e64df96bfb0a9))
* support reloading of sessions with lots of retries ([ebc89d2](https://github.com/apify/crawlee/commit/ebc89d2d69d5a2da6eb4e37de59ea39daf81f8f8))
* fix type errors when `playwright` is not installed ([#1637](https://github.com/apify/crawlee/issues/1637)) ([de9db0c](https://github.com/apify/crawlee/commit/de9db0c2b24019d2e1dd43206dd7f149ecdc679a))
* upgrade to puppeteer@19.x ([#1623](https://github.com/apify/crawlee/issues/1623)) ([ce36d6b](https://github.com/apify/crawlee/commit/ce36d6bd60c7adb113759126b3cb15ca222e94d0))


### Features

* add static `set` and `useStorageClient` shortcuts to `Configuration` ([2e66fa2](https://github.com/apify/crawlee/commit/2e66fa2fad84aee2dca08b386916b465a0c012a3))
* enable migration testing ([#1583](https://github.com/apify/crawlee/issues/1583)) ([ee3a68f](https://github.com/apify/crawlee/commit/ee3a68fff1fcdf941c9a1d3734107635e9a12049))
* **playwright:** disable animations when taking screenshots ([#1601](https://github.com/apify/crawlee/issues/1601)) ([4e63034](https://github.com/apify/crawlee/commit/4e63034c7b87de405edbd84f9b1803aa101f5c78))


# [3.1.0](https://github.com/apify/crawlee/compare/v3.0.4...v3.1.0) (2022-10-13)

### Bug Fixes

* add overload for `KeyValueStore.getValue` with defaultValue ([#1541](https://github.com/apify/crawlee/issues/1541)) ([e3cb509](https://github.com/apify/crawlee/commit/e3cb509cb433e72e058b08a323dc7564e858f547))
* add retry attempts to methods in CLI ([#1588](https://github.com/apify/crawlee/issues/1588)) ([9142e59](https://github.com/apify/crawlee/commit/9142e598de68cc86d82825823c87b82a52c7b305))
* allow `label` in `enqueueLinksByClickingElements` options ([#1525](https://github.com/apify/crawlee/issues/1525)) ([18b7c25](https://github.com/apify/crawlee/commit/18b7c25592eaaa4a9f97cacc6e7154528ce54bf6))
* **basic-crawler:** handle `request.noRetry` after `errorHandler` ([#1542](https://github.com/apify/crawlee/issues/1542)) ([2a2040e](https://github.com/apify/crawlee/commit/2a2040e13209aff5e64ee47194940182b686b3a7))
* build storage classes by using `this` instead of the class ([#1596](https://github.com/apify/crawlee/issues/1596)) ([2b14eb7](https://github.com/apify/crawlee/commit/2b14eb7240d10760518e047095766084a3d255e3))
* correct some typing exports ([#1527](https://github.com/apify/crawlee/issues/1527)) ([4a136e5](https://github.com/apify/crawlee/commit/4a136e59e128f0a80ad4a1b98b87449647f23f43))
* do not hide stack trace of (retried) Type/Syntax/ReferenceErrors ([469b4b5](https://github.com/apify/crawlee/commit/469b4b58f1c19699d05da84f5f09a95d682421f0))
* **enqueueLinks:** ensure the enqueue strategy is respected alongside user patterns ([#1509](https://github.com/apify/crawlee/issues/1509)) ([2b0eeed](https://github.com/apify/crawlee/commit/2b0eeed3c5b0a69265f7d0567028e5707af4835b))
* **enqueueLinks:** prevent useless request creations when filtering by user patterns ([#1510](https://github.com/apify/crawlee/issues/1510)) ([cb8fe36](https://github.com/apify/crawlee/commit/cb8fe3664db1bd4cba9c2b2185e96bceddabb333))
* export `Cookie` from `crawlee` metapackage ([7b02ceb](https://github.com/apify/crawlee/commit/7b02cebc6920da9bd36d63802df0f7d6abec3887))
* handle redirect cookies ([#1521](https://github.com/apify/crawlee/issues/1521)) ([2f7fc7c](https://github.com/apify/crawlee/commit/2f7fc7cc1d27553d94a915667f0e6d2af599a80c))
* **http-crawler:** do not hang on POST without payload ([#1546](https://github.com/apify/crawlee/issues/1546)) ([8c87390](https://github.com/apify/crawlee/commit/8c87390e0db1924f463019cc55dfc265b12db2a9))
* remove undeclared dependency on core package from puppeteer utils ([827ae60](https://github.com/apify/crawlee/commit/827ae60d6c77e8c7271408493c3750a67ef8a9b4))
* support TypeScript 4.8 ([#1507](https://github.com/apify/crawlee/issues/1507)) ([4c3a504](https://github.com/apify/crawlee/commit/4c3a5045931a7f270bf8eda8a6417466b32fc99b))
* wait for persist state listeners to run when event manager closes ([#1481](https://github.com/apify/crawlee/issues/1481)) ([aa550ed](https://github.com/apify/crawlee/commit/aa550edf7e016497e8e0323e18b14bf32b416155))


### Features

* add `Dataset.exportToValue` ([#1553](https://github.com/apify/crawlee/issues/1553)) ([acc6344](https://github.com/apify/crawlee/commit/acc6344f0e52854b4c4c833dbf7aede2547c111e))
* add `Dataset.getData()` shortcut ([522ed6e](https://github.com/apify/crawlee/commit/522ed6e209aea4aa8285ddbb336f027a36cfb6bc))
* add `utils.downloadListOfUrls` to crawlee metapackage ([7b33b0a](https://github.com/apify/crawlee/commit/7b33b0a582a75758cfca53e3ed92d6d3e392b601))
* add `utils.parseOpenGraph()` ([#1555](https://github.com/apify/crawlee/issues/1555)) ([059f85e](https://github.com/apify/crawlee/commit/059f85ebe577888d448b196f89d0f4ec1dff371e))
* add `utils.playwright.compileScript` ([#1559](https://github.com/apify/crawlee/issues/1559)) ([2e14162](https://github.com/apify/crawlee/commit/2e141625f27aa58e2195ab37ed2e31691b58f4c0))
* add `utils.playwright.infiniteScroll` ([#1543](https://github.com/apify/crawlee/issues/1543)) ([60c8289](https://github.com/apify/crawlee/commit/60c8289571f3b6bce908ef7d1636b59faebdbf87)), closes [#1528](https://github.com/apify/crawlee/issues/1528)
* add `utils.playwright.saveSnapshot` ([#1544](https://github.com/apify/crawlee/issues/1544)) ([a4ceef0](https://github.com/apify/crawlee/commit/a4ceef044f0c5afdfd964dd1163a260463a60f52))
* add global `useState` helper ([#1551](https://github.com/apify/crawlee/issues/1551)) ([2b03177](https://github.com/apify/crawlee/commit/2b0317772a2bb0d29b73ff86719caf9db394d507))
* add static `Dataset.exportToValue` ([#1564](https://github.com/apify/crawlee/issues/1564)) ([a7c17d4](https://github.com/apify/crawlee/commit/a7c17d434559785d66c1220d22ea79961bda2eec))
* allow disabling storage persistence ([#1539](https://github.com/apify/crawlee/issues/1539)) ([f65e3c6](https://github.com/apify/crawlee/commit/f65e3c6a7e1efc02fac5f32046bb27da5a1c8e78))
* bump puppeteer support to 17.x ([#1519](https://github.com/apify/crawlee/issues/1519)) ([b97a852](https://github.com/apify/crawlee/commit/b97a85282b64cfb6d48b0aa71f5cc79525a80295))
* **core:** add `forefront` option to `enqueueLinks` helper ([f8755b6](https://github.com/apify/crawlee/commit/f8755b633212138671a76a8d5e0af17c12d46e10)), closes [#1595](https://github.com/apify/crawlee/issues/1595)
* don't close page before calling errorHandler ([#1548](https://github.com/apify/crawlee/issues/1548)) ([1c8cd82](https://github.com/apify/crawlee/commit/1c8cd82611e93e4991b49b8ba2f1842457875680))
* enqueue links by clicking for Playwright ([#1545](https://github.com/apify/crawlee/issues/1545)) ([3d25ade](https://github.com/apify/crawlee/commit/3d25adefa7570433a9fa636941684bc2701b8ddd))
* error tracker ([#1467](https://github.com/apify/crawlee/issues/1467)) ([6bfe1ce](https://github.com/apify/crawlee/commit/6bfe1ce0161f1e26f97e2b8e5c02ec9ca608fe30))
* make the CLI download directly from GitHub ([#1540](https://github.com/apify/crawlee/issues/1540)) ([3ff398a](https://github.com/apify/crawlee/commit/3ff398a2f114760d33c43b5bc0c2447e2e48a72e))
* **router:** add userdata generic to addHandler ([#1547](https://github.com/apify/crawlee/issues/1547)) ([19cdf13](https://github.com/apify/crawlee/commit/19cdf1380abdf9aa8f337a96a4666f8f650bad69))
* use JSON5 for `INPUT.json` to support comments ([#1538](https://github.com/apify/crawlee/issues/1538)) ([09133ff](https://github.com/apify/crawlee/commit/09133ffa744436b60fc452b4f97caf1a18ebfced))



## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)

### Features

* bump puppeteer support to 15.1


### Bug Fixes

* key value stores emitting an error when multiple write promises ran in parallel ([#1460](https://github.com/apify/crawlee/issues/1460)) ([f201cca](https://github.com/apify/crawlee/commit/f201cca4a99d1c8b3e87be0289d5b3b363048f09))
* fix dockerfiles in project templates



## [3.0.3](https://github.com/apify/crawlee/compare/v3.0.2...v3.0.3) (2022-08-11)

### Fixes

* add missing configuration to CheerioCrawler constructor ([#1432](https://github.com/apify/crawlee/pull/1432))
* sendRequest types ([#1445](https://github.com/apify/crawlee/pull/1445))
* respect `headless` option in browser crawlers ([#1455](https://github.com/apify/crawlee/pull/1455))
* make `CheerioCrawlerOptions` type more loose ([d871d8c](https://github.com/apify/crawlee/commit/d871d8caf22bc8d8ca1041e4975f3c95eae4b487))
* improve dockerfiles and project templates ([7c21a64](https://github.com/apify/crawlee/commit/7c21a646360d10453f17380f9882ac52d06fedb6))

### Features

* add `utils.playwright.blockRequests()` ([#1447](https://github.com/apify/crawlee/pull/1447))
* http-crawler ([#1440](https://github.com/apify/crawlee/pull/1440))
* prefer `/INPUT.json` files for `KeyValueStore.getInput()` ([#1453](https://github.com/apify/crawlee/pull/1453))
* jsdom-crawler ([#1451](https://github.com/apify/crawlee/pull/1451))
* add `RetryRequestError` + add error to the context for BC ([#1443](https://github.com/apify/crawlee/pull/1443))
* add `keepAlive` to crawler options ([#1452](https://github.com/apify/crawlee/pull/1452))


## [3.0.2](https://github.com/apify/crawlee/compare/v3.0.1...v3.0.2) (2022-07-28)

### Fixes

* regression in resolving the base url for enqueue link filtering ([1422](https://github.com/apify/crawlee/pull/1422))
* improve file saving on memory storage ([1421](https://github.com/apify/crawlee/pull/1421))
* add `UserData` type argument to `CheerioCrawlingContext` and related interfaces ([1424](https://github.com/apify/crawlee/pull/1424))
* always limit `desiredConcurrency` to the value of `maxConcurrency` ([bcb689d](https://github.com/apify/crawlee/commit/bcb689d4cb90835136295d879e710969ebaf29fa))
* wait for storage to finish before resolving `crawler.run()` ([9d62d56](https://github.com/apify/crawlee/commit/9d62d565c2ff8d058164c22333b07b7d2bf79ee0))
* using explicitly typed router with `CheerioCrawler` ([07b7e69](https://github.com/apify/crawlee/commit/07b7e69e1a7b7c89b8a5538279eb6de8be0effde))
* declare dependency on `ow` in `@crawlee/cheerio` package ([be59f99](https://github.com/apify/crawlee/commit/be59f992d2897ce5c02349bbcc62472d99bb2718))
* use `crawlee@^3.0.0` in the CLI templates ([6426f22](https://github.com/apify/crawlee/commit/6426f22ce53fcce91b1d8686577557bae09fc0e9))
* fix building projects with TS when puppeteer and playwright are not installed ([1404](https://github.com/apify/crawlee/pull/1404))
* enqueueLinks should respect full URL of the current request for relative link resolution ([1427](https://github.com/apify/crawlee/pull/1427))
* use `desiredConcurrency: 10` as the default for `CheerioCrawler` ([1428](https://github.com/apify/crawlee/pull/1428))

### Features

* feat: allow configuring what status codes will cause session retirement ([1423](https://github.com/apify/crawlee/pull/1423))
* feat: add support for middlewares to the `Router` via `use` method ([1431](https://github.com/apify/crawlee/pull/1431))


## [3.0.1](https://github.com/apify/crawlee/compare/v3.0.0...v3.0.1) (2022-07-26)

### Fixes

* remove `JSONData` generic type arg from `CheerioCrawler` in ([#1402](https://github.com/apify/crawlee/pull/1402))
* rename default storage folder to just `storage` in ([#1403](https://github.com/apify/crawlee/pull/1403))
* remove trailing slash for proxyUrl in ([#1405](https://github.com/apify/crawlee/pull/1405))
* run browser crawlers in headless mode by default in ([#1409](https://github.com/apify/crawlee/pull/1409))
* rename interface `FailedRequestHandler` to `ErrorHandler` in ([#1410](https://github.com/apify/crawlee/pull/1410))
* ensure default route is not ignored in `CheerioCrawler` in ([#1411](https://github.com/apify/crawlee/pull/1411))
* add `headless` option to `BrowserCrawlerOptions` in ([#1412](https://github.com/apify/crawlee/pull/1412))
* processing custom cookies in ([#1414](https://github.com/apify/crawlee/pull/1414))
* enqueue link not finding relative links if the checked page is redirected in ([#1416](https://github.com/apify/crawlee/pull/1416))
* fix building projects with TS when puppeteer and playwright are not installed in ([#1404](https://github.com/apify/crawlee/pull/1404))
* calling `enqueueLinks` in browser crawler on page without any links in ([385ca27](https://github.com/apify/crawlee/commit/385ca27c4c50096f2e28bf0da369d6aaf849a73b))
* improve error message when no default route provided in ([04c3b6a](https://github.com/apify/crawlee/commit/04c3b6ac2fd151379d57e95bde085e2a098d1b76))

### Features

* feat: add parseWithCheerio for puppeteer & playwright in ([#1418](https://github.com/apify/crawlee/pull/1418))


## [3.0.0](https://github.com/apify/crawlee/compare/v2.3.2...v3.0.0) (2022-07-13)

This section summarizes most of the breaking changes between Crawlee (v3) and Apify SDK (v2). Crawlee is the spiritual successor to Apify SDK, so we decided to keep the versioning and release Crawlee as v3.

### Crawlee vs Apify SDK

Up until version 3 of `apify`, the package contained both scraping related tools and Apify platform related helper methods. With v3 we are splitting the whole project into two main parts:

- Crawlee, the new web-scraping library, available as `crawlee` package on NPM
- Apify SDK, helpers for the Apify platform, available as `apify` package on NPM

Moreover, the Crawlee library is published as several packages under `@crawlee` namespace:

- `@crawlee/core`: the base for all the crawler implementations, also contains things like `Request`, `RequestQueue`, `RequestList` or `Dataset` classes
- `@crawlee/basic`: exports `BasicCrawler`
- `@crawlee/cheerio`: exports `CheerioCrawler`
- `@crawlee/browser`: exports `BrowserCrawler` (which is used for creating `@crawlee/playwright` and `@crawlee/puppeteer`)
- `@crawlee/playwright`: exports `PlaywrightCrawler`
- `@crawlee/puppeteer`: exports `PuppeteerCrawler`
- `@crawlee/memory-storage`: `@apify/storage-local` alternative
- `@crawlee/browser-pool`: previously `browser-pool` package
- `@crawlee/utils`: utility methods
- `@crawlee/types`: holds TS interfaces mainly about the `StorageClient`

#### Installing Crawlee

> As Crawlee is not yet released as `latest`, we need to install from the `next` distribution tag!

Most of the Crawlee packages are extending and reexporting each other, so it's enough to install just the one you plan on using, e.g. `@crawlee/playwright` if you plan on using `playwright` - it already contains everything from the `@crawlee/browser` package, which includes everything from `@crawlee/basic`, which includes everything from `@crawlee/core`.

```bash
npm install crawlee@next
```

Or if all we need is cheerio support, we can install only @crawlee/cheerio

```bash
npm install @crawlee/cheerio@next
```

When using `playwright` or `puppeteer`, we still need to install those dependencies explicitly - this allows the users to be in control of which version will be used.

```bash
npm install crawlee@next playwright
# or npm install @crawlee/playwright@next playwright
```

Alternatively we can also use the `crawlee` meta-package which contains (re-exports) most of the `@crawlee/*` packages, and therefore contains all the crawler classes.

> Sometimes you might want to use some utility methods from `@crawlee/utils`, so you might want to install that as well. This package contains some utilities that were previously available under `Apify.utils`. Browser related utilities can be also found in the crawler packages (e.g. `@crawlee/playwright`).

### Full TypeScript support

Both Crawlee and Apify SDK are full TypeScript rewrite, so they include up-to-date types in the package. For your TypeScript crawlers we recommend using our predefined TypeScript configuration from `@apify/tsconfig` package. Don't forget to set the `module` and `target` to `ES2022` or above to be able to use top level await.

> The `@apify/tsconfig` config has [`noImplicitAny`](https://www.typescriptlang.org/tsconfig#noImplicitAny) enabled, you might want to disable it during the initial development as it will cause build failures if you left some unused local variables in your code.

```json title="tsconfig.json"
{
    "extends": "@apify/tsconfig",
    "compilerOptions": {
        "module": "ES2022",
        "target": "ES2022",
        "outDir": "dist",
        "lib": ["DOM"]
    },
    "include": [
        "./src/**/*"
    ]
}
```

#### Docker build

For `Dockerfile` we recommend using multi-stage build, so you don't install the dev dependencies like TypeScript in your final image:

```dockerfile title="Dockerfile"
# using multistage build, as we need dev deps to build the TS source code
FROM apify/actor-node:16 AS builder

# copy all files, install all dependencies (including dev deps) and build the project
COPY . ./
RUN npm install --include=dev \
    && npm run build

# create final image
FROM apify/actor-node:16
# copy only necessary files
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/README.md ./
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/apify.json ./apify.json
COPY --from=builder /usr/src/app/INPUT_SCHEMA.json ./INPUT_SCHEMA.json

# install only prod deps
RUN npm --quiet set progress=false \
    && npm install --only=prod --no-optional \
    && echo "Installed NPM packages:" \
    && (npm list --only=prod --no-optional --all || true) \
    && echo "Node.js version:" \
    && node --version \
    && echo "NPM version:" \
    && npm --version

# run compiled code
CMD npm run start:prod
```

### Browser fingerprints

Previously we had a magical `stealth` option in the puppeteer crawler that enabled several tricks aiming to mimic the real users as much as possible. While this worked to a certain degree, we decided to replace it with generated browser fingerprints.

In case we don't want to have dynamic fingerprints, we can disable this behaviour via `useFingerprints` in `browserPoolOptions`:

 ```ts
const crawler = new PlaywrightCrawler({
    browserPoolOptions: {
        useFingerprints: false,
    },
});
 ```

### Session cookie method renames

Previously, if we wanted to get or add cookies for the session that would be used for the request, we had to call `session.getPuppeteerCookies()` or `session.setPuppeteerCookies()`. Since this method could be used for any of our crawlers, not just `PuppeteerCrawler`, the methods have been renamed to `session.getCookies()` and `session.setCookies()` respectively. Otherwise, their usage is exactly the same!

### Memory storage

When we store some data or intermediate state (like the one `RequestQueue` holds), we now use `@crawlee/memory-storage` by default. It is an alternative to the `@apify/storage-local`, that stores the state inside memory (as opposed to SQLite database used by `@apify/storage-local`). While the state is stored in memory, it also dumps it to the file system, so we can observe it, as well as respects the existing data stored in KeyValueStore (e.g. the `INPUT.json` file).

When we want to run the crawler on Apify platform, we need to use `Actor.init` or `Actor.main`, which will automatically switch the storage client to `ApifyClient` when on the Apify platform.

We can still use the `@apify/storage-local`, to do it, first install it pass it to the `Actor.init` or `Actor.main` options:

> `@apify/storage-local` v2.1.0+ is required for Crawlee

```ts
import { Actor } from 'apify';
import { ApifyStorageLocal } from '@apify/storage-local';

const storage = new ApifyStorageLocal(/* options like `enableWalMode` belong here */);
await Actor.init({ storage });
```

### Purging of the default storage

Previously the state was preserved between local runs, and we had to use `--purge` argument of the `apify-cli`. With Crawlee, this is now the default behaviour, we purge the storage automatically on `Actor.init/main` call. We can opt out of it via `purge: false` in the `Actor.init` options.

### Renamed crawler options and interfaces

Some options were renamed to better reflect what they do. We still support all the old parameter names too, but not at the TS level.

* `handleRequestFunction` -> `requestHandler`
* `handlePageFunction` -> `requestHandler`
* `handleRequestTimeoutSecs` -> `requestHandlerTimeoutSecs`
* `handlePageTimeoutSecs` -> `requestHandlerTimeoutSecs`
* `requestTimeoutSecs` -> `navigationTimeoutSecs`
* `handleFailedRequestFunction` -> `failedRequestHandler`

We also renamed the crawling context interfaces, so they follow the same convention and are more meaningful:

* `CheerioHandlePageInputs` -> `CheerioCrawlingContext`
* `PlaywrightHandlePageFunction` -> `PlaywrightCrawlingContext`
* `PuppeteerHandlePageFunction` -> `PuppeteerCrawlingContext`

### Context aware helpers

Some utilities previously available under `Apify.utils` namespace are now moved to the crawling context and are _context aware_. This means they have some parameters automatically filled in from the context, like the current `Request` instance or current `Page` object, or the `RequestQueue` bound to the crawler.

#### Enqueuing links

One common helper that received more attention is the `enqueueLinks`. As mentioned above, it is context aware - we no longer need pass in the `requestQueue` or `page` arguments (or the cheerio handle `$`). In addition to that, it now offers 3 enqueuing strategies:

* `EnqueueStrategy.All` (`'all'`): Matches any URLs found
* `EnqueueStrategy.SameHostname` (`'same-hostname'`) Matches any URLs that have the same subdomain as the base URL (default)
* `EnqueueStrategy.SameDomain` (`'same-domain'`) Matches any URLs that have the same domain name. For example, `https://wow.an.example.com` and `https://example.com` will both be matched for a base url of `https://example.com`.

This means we can even call `enqueueLinks()` without any parameters. By default, it will go through all the links found on current page and filter only those targeting the same subdomain.

Moreover, we can specify patterns the URL should match via globs:

```ts
const crawler = new PlaywrightCrawler({
    async requestHandler({ enqueueLinks }) {
        await enqueueLinks({
            globs: ['https://apify.com/*/*'],
            // we can also use `regexps` and `pseudoUrls` keys here
        });
    },
});
```

### Implicit `RequestQueue` instance

All crawlers now have the `RequestQueue` instance automatically available via `crawler.getRequestQueue()` method. It will create the instance for you if it does not exist yet. This mean we no longer need to create the `RequestQueue` instance manually, and we can just use `crawler.addRequests()` method described underneath.

> We can still create the `RequestQueue` explicitly, the `crawler.getRequestQueue()` method will respect that and return the instance provided via crawler options.

### `crawler.addRequests()`

We can now add multiple requests in batches. The newly added `addRequests` method will handle everything for us. It enqueues the first 1000 requests and resolves, while continuing with the rest in the background, again in a smaller 1000 items batches, so we don't fall into any API rate limits. This means the crawling will start almost immediately (within few seconds at most), something previously possible only with a combination of `RequestQueue` and `RequestList`.

```ts
// will resolve right after the initial batch of 1000 requests is added
const result = await crawler.addRequests([/* many requests, can be even millions */]);

// if we want to wait for all the requests to be added, we can await the `waitForAllRequestsToBeAdded` promise
await result.waitForAllRequestsToBeAdded;
```

### Less verbose error logging

Previously an error thrown from inside request handler resulted in full error object being logged. With Crawlee, we log only the error message as a warning as long as we know the request will be retried. If you want to enable verbose logging like in v2, use the `CRAWLEE_VERBOSE_LOG` env var.

### Removal of `requestAsBrowser`

In v1 we replaced the underlying implementation of `requestAsBrowser` to be just a proxy over calling [`got-scraping`](https://github.com/apify/got-scraping) - our custom extension to `got` that tries to mimic the real browsers as much as possible. With v3, we are removing the `requestAsBrowser`, encouraging the use of [`got-scraping`](https://github.com/apify/got-scraping) directly.

For easier migration, we also added `context.sendRequest()` helper that allows processing the context bound `Request` object through [`got-scraping`](https://github.com/apify/got-scraping):

```ts
const crawler = new BasicCrawler({
    async requestHandler({ sendRequest, log }) {
        // we can use the options parameter to override gotScraping options
        const res = await sendRequest({ responseType: 'json' });
        log.info('received body', res.body);
    },
});
```

#### How to use `sendRequest()`?

See [the Got Scraping guide](https://crawlee.dev/js/docs/3.18/guides/got-scraping).

#### Removed options

The `useInsecureHttpParser` option has been removed. It's permanently set to `true` in order to better mimic browsers' behavior.

Got Scraping automatically performs protocol negotiation, hence we removed the `useHttp2` option. It's set to `true` - 100% of browsers nowadays are capable of HTTP/2 requests. Oh, more and more of the web is using it too!

#### Renamed options

In the `requestAsBrowser` approach, some of the options were named differently. Here's a list of renamed options:

##### `payload`

This options represents the body to send. It could be a `string` or a `Buffer`. However, there is no `payload` option anymore. You need to use `body` instead. Or, if you wish to send JSON, `json`. Here's an example:

```ts
// Before:
await Apify.utils.requestAsBrowser({ …, payload: 'Hello, world!' });
await Apify.utils.requestAsBrowser({ …, payload: Buffer.from('c0ffe', 'hex') });
await Apify.utils.requestAsBrowser({ …, json: { hello: 'world' } });

// After:
await gotScraping({ …, body: 'Hello, world!' });
await gotScraping({ …, body: Buffer.from('c0ffe', 'hex') });
await gotScraping({ …, json: { hello: 'world' } });
```

##### `ignoreSslErrors`

It has been renamed to `https.rejectUnauthorized`. By default, it's set to `false` for convenience. However, if you want to make sure the connection is secure, you can do the following:

```ts
// Before:
await Apify.utils.requestAsBrowser({ …, ignoreSslErrors: false });

// After:
await gotScraping({ …, https: { rejectUnauthorized: true } });
```

Please note: the meanings are opposite! So we needed to invert the values as well.

##### `header-generator` options

`useMobileVersion`, `languageCode` and `countryCode` no longer exist. Instead, you need to use `headerGeneratorOptions` directly:

```ts
// Before:
await Apify.utils.requestAsBrowser({
    …,
    useMobileVersion: true,
    languageCode: 'en',
    countryCode: 'US',
});

// After:
await gotScraping({
    …,
    headerGeneratorOptions: {
        devices: ['mobile'], // or ['desktop']
        locales: ['en-US'],
    },
});
```

##### `timeoutSecs`

In order to set a timeout, use `timeout.request` (which is **milliseconds** now).

```ts
// Before:
await Apify.utils.requestAsBrowser({
    …,
    timeoutSecs: 30,
});

// After:
await gotScraping({
    …,
    timeout: {
        request: 30 * 1000,
    },
});
```

##### `throwOnHttpErrors`

`throwOnHttpErrors` → `throwHttpErrors`. This options throws on unsuccessful HTTP status codes, for example `404`. By default, it's set to `false`.

##### `decodeBody`

`decodeBody` → `decompress`. This options decompresses the body. Defaults to `true` - please do not change this or websites will break (unless you know what you're doing!).

##### `abortFunction`

This function used to make the promise throw on specific responses, if it returned `true`. However, it wasn't that useful.

You probably want to cancel the request instead, which you can do in the following way:

```ts
const promise = gotScraping(…);

promise.on('request', request => {
    // Please note this is not a Got Request instance, but a ClientRequest one.
    // https://nodejs.org/api/http.html#class-httpclientrequest

    if (request.protocol !== 'https:') {
        // Unsecure request, abort.
        promise.cancel();

        // If you set `isStream` to `true`, please use `stream.destroy()` instead.
    }
});

const response = await promise;
```

### Removal of browser pool plugin mixing

Previously, you were able to have a browser pool that would mix Puppeteer and Playwright plugins (or even your own custom plugins if you've built any). As of this version, that is no longer allowed, and creating such a browser pool will cause an error to be thrown (it's expected that all plugins that will be used are of the same type).

### Handling requests outside of browser

One small feature worth mentioning is the ability to handle requests with browser crawlers outside the browser. To do that, we can use a combination of `Request.skipNavigation` and `context.sendRequest()`.

Take a look at how to achieve this by checking out the [Skipping navigation for certain requests](https://crawlee.dev/js/docs/examples/skip-navigation) example!

### Logging

Crawlee exports the default `log` instance directly as a named export. We also have a scoped `log` instance provided in the crawling context - this one will log messages prefixed with the crawler name and should be preferred for logging inside the request handler.

```ts
const crawler = new CheerioCrawler({
    async requestHandler({ log, request }) {
        log.info(`Opened ${request.loadedUrl}`);
    },
});
```

### Auto-saved crawler state

Every crawler instance now has `useState()` method that will return a state object we can use. It will be automatically saved when `persistState` event occurs. The value is cached, so we can freely call this method multiple times and get the exact same reference. No need to worry about saving the value either, as it will happen automatically.

```ts
const crawler = new CheerioCrawler({
    async requestHandler({ crawler }) {
        const state = await crawler.useState({ foo: [] as number[] });
        // just change the value, no need to care about saving it
        state.foo.push(123);
    },
});
```

### Apify SDK

The Apify platform helpers can be now found in the Apify SDK (`apify` NPM package). It exports the `Actor` class that offers following static helpers:

* `ApifyClient` shortcuts: `addWebhook()`, `call()`, `callTask()`, `metamorph()`
* helpers for running on Apify platform: `init()`, `exit()`, `fail()`, `main()`, `isAtHome()`, `createProxyConfiguration()`
* storage support: `getInput()`, `getValue()`, `openDataset()`, `openKeyValueStore()`, `openRequestQueue()`, `pushData()`, `setValue()`
* events support: `on()`, `off()`
* other utilities: `getEnv()`, `newClient()`, `reboot()`

`Actor.main` is now just a syntax sugar around calling `Actor.init()` at the beginning and `Actor.exit()` at the end (plus wrapping the user function in try/catch block). All those methods are async and should be awaited - with node 16 we can use the top level await for that. In other words, following is equivalent:

```ts
import { Actor } from 'apify';

await Actor.init();
// your code
await Actor.exit('Crawling finished!');
```

```ts
import { Actor } from 'apify';

await Actor.main(async () => {
    // your code
}, { statusMessage: 'Crawling finished!' });
```

`Actor.init()` will conditionally set the storage implementation of Crawlee to the `ApifyClient` when running on the Apify platform, or keep the default (memory storage) implementation otherwise. It will also subscribe to the websocket events (or mimic them locally). `Actor.exit()` will handle the tear down and calls `process.exit()` to ensure our process won't hang indefinitely for some reason.

#### Events

Apify SDK (v2) exports `Apify.events`, which is an `EventEmitter` instance. With Crawlee, the events are managed by [`EventManager`](https://crawlee.dev/js/api/core/class/EventManager) class instead. We can either access it via `Actor.eventManager` getter, or use `Actor.on` and `Actor.off` shortcuts instead.

```diff
-Apify.events.on(...);
+Actor.on(...);
```

> We can also get the [`EventManager`](https://crawlee.dev/js/api/core/class/EventManager) instance via `Configuration.getEventManager()`.

In addition to the existing events, we now have an `exit` event fired when calling `Actor.exit()` (which is called at the end of `Actor.main()`). This event allows you to gracefully shut down any resources when `Actor.exit` is called.

### Smaller/internal breaking changes

* `Apify.call()` is now just a shortcut for running `ApifyClient.actor(actorId).call(input, options)`, while also taking the token inside env vars into account
* `Apify.callTask()` is now just a shortcut for running `ApifyClient.task(taskId).call(input, options)`, while also taking the token inside env vars into account
* `Apify.metamorph()` is now just a shortcut for running `ApifyClient.task(taskId).metamorph(input, options)`, while also taking the ACTOR_RUN_ID inside env vars into account
* `Apify.waitForRunToFinish()` has been removed, use `ApifyClient.waitForFinish()` instead
* `Actor.main/init` purges the storage by default
* remove `purgeLocalStorage` helper, move purging to the storage class directly
    * `StorageClient` interface now has optional `purge` method
    * purging happens automatically via `Actor.init()` (you can opt out via `purge: false` in the options of `init/main` methods)
* `QueueOperationInfo.request` is no longer available
* `Request.handledAt` is now string date in ISO format
* `Request.inProgress` and `Request.reclaimed` are now `Set`s instead of POJOs
* `injectUnderscore` from puppeteer utils has been removed
* `APIFY_MEMORY_MBYTES` is no longer taken into account, use `CRAWLEE_AVAILABLE_MEMORY_RATIO` instead
* some `AutoscaledPool` options are no longer available:
    * `cpuSnapshotIntervalSecs` and `memorySnapshotIntervalSecs` has been replaced with top level `systemInfoIntervalMillis` configuration
    * `maxUsedCpuRatio` has been moved to the top level configuration
* `ProxyConfiguration.newUrlFunction` can be async. `.newUrl()` and `.newProxyInfo()` now return promises.
* `prepareRequestFunction` and `postResponseFunction` options are removed, use navigation hooks instead
* `gotoFunction` and `gotoTimeoutSecs` are removed
* removed compatibility fix for old/broken request queues with null `Request` props
* `fingerprintsOptions` renamed to `fingerprintOptions` (`fingerprints` -> `fingerprint`).
* `fingerprintOptions` now accept `useFingerprintCache` and `fingerprintCacheSize` (instead of `useFingerprintPerProxyCache` and `fingerprintPerProxyCacheSize`, which are now no longer available). This is because the cached fingerprints are no longer connected to proxy URLs but to sessions.


## [2.3.2](https://github.com/apify/crawlee/compare/v2.3.1...v2.3.2) (2022-05-05)

* fix: use default user agent for playwright with chrome instead of the default "headless UA"
* fix: always hide webdriver of chrome browsers

## [2.3.1](https://github.com/apify/crawlee/compare/v2.3.0...v2.3.1) (2022-05-03)

* fix: `utils.apifyClient` early instantiation (#1330)
* feat: `utils.playwright.injectJQuery()` (#1337)
* feat: add `keyValueStore` option to `Statistics` class (#1345)
* fix: ensure failed req count is correct when using `RequestList` (#1347)
* fix: random puppeteer crawler (running in headful mode) failure (#1348)
  > This should help with the `We either navigate top level or have old version of the navigated frame` bug in puppeteer.
* fix: allow returning falsy values in `RequestTransform`'s return type

## [2.3.0](https://github.com/apify/crawlee/compare/v2.2.2...v2.3.0) (2022-04-07)

* feat: accept more social media patterns (#1286)
* feat: add multiple click support to `enqueueLinksByClickingElements` (#1295)
* feat: instance-scoped "global" configuration (#1315)
* feat: requestList accepts proxyConfiguration for requestsFromUrls (#1317)
* feat: update `playwright` to v1.20.2
* feat: update `puppeteer` to v13.5.2
  > We noticed that with this version of puppeteer actor run could crash with
  > `We either navigate top level or have old version of the navigated frame` error
  > (puppeteer issue [here](https://github.com/puppeteer/puppeteer/issues/7050)).
  > It should not happen while running the browser in headless mode.
  > In case you need to run the browser in headful mode (`headless: false`),
  > we recommend pinning puppeteer version to `10.4.0` in actor `package.json` file.
* feat: stealth deprecation (#1314)
* feat: allow passing a stream to KeyValueStore.setRecord (#1325)
* fix: use correct apify-client instance for snapshotting (#1308)
* fix: automatically reset `RequestQueue` state after 5 minutes of inactivity, closes #997
* fix: improve guessing of chrome executable path on windows (#1294)
* fix: prune CPU snapshots locally (#1313)
* fix: improve browser launcher types (#1318)

### 0 concurrency mitigation

This release should resolve the 0 concurrency bug by automatically resetting the
internal `RequestQueue` state after 5 minutes of inactivity.

We now track last activity done on a `RequestQueue` instance:

* added new request
* started processing a request (added to `inProgress` cache)
* marked request as handled
* reclaimed request

If we don't detect one of those actions in last 5 minutes, and we have some
requests in the `inProgress` cache, we try to reset the state. We can override
this limit via `CRAWLEE_INTERNAL_TIMEOUT` env var.

This should finally resolve the 0 concurrency bug, as it was always about
stuck requests in the `inProgress` cache.

## [2.2.2](https://github.com/apify/crawlee/compare/v2.2.1...v2.2.2) (2022-02-14)

* fix: ensure `request.headers` is set
* fix: lower `RequestQueue` API timeout to 30 seconds
* improve logging for fetching next request and timeouts

## [2.2.1](https://github.com/apify/crawlee/compare/v2.2.0...v2.2.1) (2022-01-03)

* fix: ignore requests that are no longer in progress (#1258)
* fix: do not use `tryCancel()` from inside sync callback (#1265)
* fix: revert to puppeteer 10.x (#1276)
* fix: wait when `body` is not available in `infiniteScroll()` from Puppeteer utils (#1238)
* fix: expose logger classes on the `utils.log` instance (#1278)

## [2.2.0](https://github.com/apify/crawlee/compare/v2.1.0...v2.2.0) (2021-12-17)

### Proxy per page

Up until now, browser crawlers used the same session (and therefore the same proxy) for
all request from a single browser * now get a new proxy for each session. This means
that with incognito pages, each page will get a new proxy, aligning the behaviour with
`CheerioCrawler`.

This feature is not enabled by default. To use it, we need to enable `useIncognitoPages`
flag under `launchContext`:

```ts
new Apify.Playwright({
    launchContext: {
        useIncognitoPages: true,
    },
    // ...
})
```

> Note that currently there is a performance overhead for using `useIncognitoPages`.
> Use this flag at your own will.

We are planning to enable this feature by default in SDK v3.0.

### Abortable timeouts

Previously when a page function timed out, the task still kept running. This could lead to requests being processed multiple times. In v2.2 we now have abortable timeouts that will cancel the task as
early as possible.

### Mitigation of zero concurrency issue

Several new timeouts were added to the task function, which should help mitigate the zero concurrency bug. Namely fetching of next request information and reclaiming failed requests back to the queue
are now executed with a timeout with 3 additional retries before the task fails. The timeout is always at least 300s (5 minutes), or `requestHandlerTimeoutSecs` if that value is higher.

### Full list of changes

* fix `RequestError: URI malformed` in cheerio crawler (#1205)
* only provide Cookie header if cookies are present (#1218)
* handle extra cases for `diffCookie` (#1217)
* add timeout for task function (#1234)
* implement proxy per page in browser crawlers (#1228)
* add fingerprinting support (#1243)
* implement abortable timeouts (#1245)
* add timeouts with retries to `runTaskFunction()` (#1250)
* automatically convert google spreadsheet URLs to CSV exports (#1255)

## [2.1.0](https://github.com/apify/crawlee/compare/v2.0.7...v2.1.0) (2021-10-07)

* automatically convert google docs share urls to csv download ones in request list (#1174)
* use puppeteer emulating scrolls instead of `window.scrollBy` (#1170)
* warn if apify proxy is used in proxyUrls (#1173)
* fix `YOUTUBE_REGEX_STRING` being too greedy (#1171)
* add `purgeLocalStorage` utility method (#1187)
* catch errors inside request interceptors (#1188, #1190)
* add support for cgroups v2 (#1177)
* fix incorrect offset in `fixUrl` function (#1184)
* support channel and user links in YouTube regex (#1178)
* fix: allow passing `requestsFromUrl` to `RequestListOptions` in TS (#1191)
* allow passing `forceCloud` down to the KV store (#1186), closes #752
* merge cookies from session with user provided ones (#1201), closes #1197
* use `ApifyClient` v2 (full rewrite to TS)

## [2.0.7](https://github.com/apify/crawlee/compare/v2.0.6...v2.0.7) (2021-09-08)

* Fix casting of int/bool environment variables (e.g. `APIFY_LOCAL_STORAGE_ENABLE_WAL_MODE`), closes #956
* Fix incognito pages and user data dir (#1145)
* Add `@ts-ignore` comments to imports of optional peer dependencies (#1152)
* Use config instance in `sdk.openSessionPool()` (#1154)
* Add a breaking callback to `infiniteScroll` (#1140)

## [2.0.6](https://github.com/apify/crawlee/compare/v2.0.5...v2.0.6) (2021-08-27)

* Fix deprecation messages logged from `ProxyConfiguration` and `CheerioCrawler`.
* Update `got-scraping` to receive multiple improvements.

## [2.0.5](https://github.com/apify/crawlee/compare/v2.0.4...v2.0.5) (2021-08-24)

* Fix error handling in puppeteer crawler

## [2.0.4](https://github.com/apify/crawlee/compare/v2.0.3...v2.0.4) (2021-08-23)

* Use `sessionToken` with `got-scraping`

## [2.0.3](https://github.com/apify/crawlee/compare/v2.0.2...v2.0.3) (2021-08-20)

* **BREAKING IN EDGE CASES** * We removed `forceUrlEncoding` in `requestAsBrowser` because we found out that recent versions of the underlying HTTP client `got` already encode URLs
  and `forceUrlEncoding` could lead to weird behavior. We think of this as fixing a bug, so we're not bumping the major version.
* Limit `handleRequestTimeoutMillis` to max valid value to prevent Node.js fallback to `1`.
* Use `got-scraping@^3.0.1`
* Disable SSL validation on MITM proxie
* Limit `handleRequestTimeoutMillis` to max valid value

## [2.0.2](https://github.com/apify/crawlee/compare/v2.0.1...v2.0.2) (2021-08-12)

* Fix serialization issues in `CheerioCrawler` caused by parser conflicts in recent versions of `cheerio`.

## [2.0.1](https://github.com/apify/crawlee/compare/v2.0.0...v2.0.1) (2021-08-06)

* Use `got-scraping` 2.0.1 until fully compatible.

## [2.0.0](https://github.com/apify/crawlee/compare/v1.3.4...v2.0.0) (2021-08-05)

* **BREAKING**: Require Node.js >=15.10.0 because HTTP2 support on lower Node.js versions is very buggy.
* **BREAKING**: Bump `cheerio` to `1.0.0-rc.10` from `rc.3`. There were breaking changes in `cheerio` between the versions so this bump might be breaking for you as well.
* Remove `LiveViewServer` which was deprecated before release of SDK v1.
