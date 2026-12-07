# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [4.0.0](https://github.com/apify/crawlee/compare/v3.18.1...v4.0.0) (2026-12-03)

### Bug Fixes

* `KVS.getPublicUrl()` reads the public URL directly from storage client ([#3286](https://github.com/apify/crawlee/issues/3286)) ([34d579b](https://github.com/apify/crawlee/commit/34d579b9fdf35d58da1531ab56e21a141be7c279)), closes [#3272](https://github.com/apify/crawlee/issues/3272) [#3076](https://github.com/apify/crawlee/issues/3076)
* **core:** accept null fields in stored requests ([#4306](https://github.com/apify/crawlee/issues/4306)) ([fe60af7](https://github.com/apify/crawlee/commit/fe60af70483a8fa81ae6f7f697c591248337ee61)), closes [#4304](https://github.com/apify/crawlee/issues/4304)
* **core:** return `undefined` from the memory queue for requests that are not in progress ([#4470](https://github.com/apify/crawlee/issues/4470)) ([1c2a458](https://github.com/apify/crawlee/commit/1c2a458b08416f6a841d15b324b80c2d07b5e95c)), closes [#4453](https://github.com/apify/crawlee/issues/4453)
* declare own `CookieJar` types in `@crawlee/types` ([#3978](https://github.com/apify/crawlee/issues/3978)) ([dd7748d](https://github.com/apify/crawlee/commit/dd7748d649c4056cfdc8532dc8608999bd5c9a7b)), closes [#3945](https://github.com/apify/crawlee/issues/3945)
* Do not store proxy passwords in persisted SessionPool state ([#4532](https://github.com/apify/crawlee/issues/4532)) ([f3cc422](https://github.com/apify/crawlee/commit/f3cc422ac30655cc6b6c3998fab171590aef488e))
* don't check record existence in getPublicUrl() ([#4086](https://github.com/apify/crawlee/issues/4086)) ([e872b81](https://github.com/apify/crawlee/commit/e872b81fdb229d43479bd7a980af4c1660859b42))
* don't time out `GotScrapingHttpClient` requests after 60 seconds ([#4376](https://github.com/apify/crawlee/issues/4376)) ([484580a](https://github.com/apify/crawlee/commit/484580ad4d8569e48b70e1942eaa5a5b742fcbd0)), closes [#4373](https://github.com/apify/crawlee/issues/4373)
* Fix purgeOnStart on aliased storages ([#4013](https://github.com/apify/crawlee/issues/4013)) ([4dbce0a](https://github.com/apify/crawlee/commit/4dbce0a6b092d7d6996f4e56b5b36d02b06afb40)), closes [#3998](https://github.com/apify/crawlee/issues/3998) [#3741](https://github.com/apify/crawlee/issues/3741)
* honor `followRedirect` in `sendRequest` and drop the unused `encoding` option ([#4469](https://github.com/apify/crawlee/issues/4469)) ([ae4e1c0](https://github.com/apify/crawlee/commit/ae4e1c09ee457cd52070e8c2a301c3f315b564cc)), closes [#4449](https://github.com/apify/crawlee/issues/4449)
* Rectify inconsistencies in the StorageClient interface family ([#3800](https://github.com/apify/crawlee/issues/3800)) ([a57768b](https://github.com/apify/crawlee/commit/a57768bfad089c6310e368f32275bd076bb5b23c))

### Features

* `fetch` API for custom http clients ([#3326](https://github.com/apify/crawlee/issues/3326)) ([e44f7f3](https://github.com/apify/crawlee/commit/e44f7f3c025e1fc2f2954e33b6b4d5ae74bd4ce7)), closes [#3071](https://github.com/apify/crawlee/issues/3071) [#3314](https://github.com/apify/crawlee/issues/3314)
* add `AbortSignal` and rename `timeout` → `timeoutMillis` in `SendRequestOptions` ([#3457](https://github.com/apify/crawlee/issues/3457)) ([c3e5697](https://github.com/apify/crawlee/commit/c3e56970a601d791d0c8b2199dc510527834d84b))
* custom `httpClient` implementation for `@crawlee/utils` and `Request` storages ([#3306](https://github.com/apify/crawlee/issues/3306)) ([b96749d](https://github.com/apify/crawlee/commit/b96749ddf2160045119b8b86a5913b6cc97a0c9b)), closes [#3030](https://github.com/apify/crawlee/issues/3030) [#3275](https://github.com/apify/crawlee/issues/3275)
* export `SessionPool` interface, minimize `ISession`, allow custom implementations ([#3644](https://github.com/apify/crawlee/issues/3644)) ([dcf8d6b](https://github.com/apify/crawlee/commit/dcf8d6bcb62fdb7a018f14209df6b39b0ec5ef18))
* extend the request lock from `extendTimeout` ([#4041](https://github.com/apify/crawlee/issues/4041)) ([1b31982](https://github.com/apify/crawlee/commit/1b31982541e4cf02e07457812e40accc261dc4f5))
* Implement storage aliases ([#3636](https://github.com/apify/crawlee/issues/3636)) ([7edc793](https://github.com/apify/crawlee/commit/7edc79397ccf48e5077615996189ac872660a2f2)), closes [#3074](https://github.com/apify/crawlee/issues/3074)
* store browser / HTTP client fingerprint in Session ([#3646](https://github.com/apify/crawlee/issues/3646)) ([342dd44](https://github.com/apify/crawlee/commit/342dd44b024af364f5c440b74dad2705339337c9)), closes [#3628](https://github.com/apify/crawlee/issues/3628)
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163)) ([32caa0c](https://github.com/apify/crawlee/commit/32caa0cc9a64f3a5d0f4b3911d91e61bc69aaac4))

### BREAKING CHANGES

* Align `DatasetClient` and `KeyValueStoreClient` interfaces with their Python counterparts ([#3627](https://github.com/apify/crawlee/issues/3627))
* Align `RequestQueueClient` interface with its Python counterpart ([#3729](https://github.com/apify/crawlee/issues/3729))
* Centralize KVS value semantics in @crawlee/core ([#3774](https://github.com/apify/crawlee/issues/3774))
* Consolidate request manager timeouts and retries ([#4509](https://github.com/apify/crawlee/issues/4509))
* Continued public surface minimization ([#4060](https://github.com/apify/crawlee/issues/4060))
* Introduce IBrowserPool interface and utilize it in BrowserCrawler ([#3669](https://github.com/apify/crawlee/issues/3669))
* move input handling to the Apify SDK ([#4155](https://github.com/apify/crawlee/issues/4155))
* Move status message handling from StorageClient to the event system ([#3818](https://github.com/apify/crawlee/issues/3818))
* Overhaul the StorageClient interface ([#3570](https://github.com/apify/crawlee/issues/3570))
* **core:** persist RequestList and SessionPool state through RecoverableState ([#4068](https://github.com/apify/crawlee/issues/4068))
* remove `tieredProxyUrls` support ([#3599](https://github.com/apify/crawlee/issues/3599))
* remove the `EventEmitter` interface from `SessionPool` ([#3643](https://github.com/apify/crawlee/issues/3643))
* Remove unnecessary parameters to storage frontend constructors ([#3880](https://github.com/apify/crawlee/issues/3880))
* Rename `StorageClient` to `StorageBackend` ([#3825](https://github.com/apify/crawlee/issues/3825))
* Rename StorageManager to StorageInstanceManager and use it to centralize storage instance caching ([#3584](https://github.com/apify/crawlee/issues/3584))
* Split MemoryStorage into FileSystemStorageClient and MemoryStorageClient ([#3740](https://github.com/apify/crawlee/issues/3740))
* The project is now native ESM without a CJS alternative. This is fine since all supported node versions allow `require(esm)`.

  Also all the dependencies are updated to the latest versions, including cheerio v1.
* use native `Request` / `Response` interface ([#3163](https://github.com/apify/crawlee/issues/3163))


## [3.18.3](https://github.com/apify/crawlee/compare/v3.18.2...v3.18.3) (2026-12-03)

**Note:** Version bump only for package @crawlee/types





## [3.18.2](https://github.com/apify/crawlee/compare/v3.18.1...v3.18.2) (2026-09-29)

**Note:** Version bump only for package @crawlee/types





## [3.18.1](https://github.com/apify/crawlee/compare/v3.18.0...v3.18.1) (2026-08-12)

**Note:** Version bump only for package @crawlee/types





# [3.18.0](https://github.com/apify/crawlee/compare/v3.17.0...v3.18.0) (2026-08-04)

**Note:** Version bump only for package @crawlee/types





# [3.17.0](https://github.com/apify/crawlee/compare/v3.16.0...v3.17.0) (2026-06-04)

**Note:** Version bump only for package @crawlee/types





# [3.16.0](https://github.com/apify/crawlee/compare/v3.15.3...v3.16.0) (2026-02-06)


### Features

* implements async iterators ([#3352](https://github.com/apify/crawlee/issues/3352)) ([7f7a4ab](https://github.com/apify/crawlee/commit/7f7a4ab3e21b801983c7d3be2aff84f4a0e83f6e)), closes [#3338](https://github.com/apify/crawlee/issues/3338)


### Performance Improvements

* drop `tsbuildinfo` from published packages ([#3243](https://github.com/apify/crawlee/issues/3243)) ([3450f27](https://github.com/apify/crawlee/commit/3450f27880afb9e9d857a54d9212b54c397aed91)), closes [#3239](https://github.com/apify/crawlee/issues/3239)





## [3.15.3](https://github.com/apify/crawlee/compare/v3.15.2...v3.15.3) (2025-11-10)

**Note:** Version bump only for package @crawlee/types





## [3.15.2](https://github.com/apify/crawlee/compare/v3.15.1...v3.15.2) (2025-10-23)

**Note:** Version bump only for package @crawlee/types





## [3.15.1](https://github.com/apify/crawlee/compare/v3.15.0...v3.15.1) (2025-09-26)

**Note:** Version bump only for package @crawlee/types





# [3.15.0](https://github.com/apify/crawlee/compare/v3.14.1...v3.15.0) (2025-09-17)

**Note:** Version bump only for package @crawlee/types





## [3.14.1](https://github.com/apify/crawlee/compare/v3.14.0...v3.14.1) (2025-08-05)

**Note:** Version bump only for package @crawlee/types





# [3.14.0](https://github.com/apify/crawlee/compare/v3.13.10...v3.14.0) (2025-07-25)

**Note:** Version bump only for package @crawlee/types





## [3.13.10](https://github.com/apify/crawlee/compare/v3.13.9...v3.13.10) (2025-07-09)

**Note:** Version bump only for package @crawlee/types





## [3.13.9](https://github.com/apify/crawlee/compare/v3.13.8...v3.13.9) (2025-06-27)

**Note:** Version bump only for package @crawlee/types





## [3.13.8](https://github.com/apify/crawlee/compare/v3.13.7...v3.13.8) (2025-06-16)


### Features

* support `KVS.listKeys()` `prefix` and `collection` parameters ([#3001](https://github.com/apify/crawlee/issues/3001)) ([5c4726d](https://github.com/apify/crawlee/commit/5c4726df96e358a9bbf44a0cd2760e4e269f0fae)), closes [#2974](https://github.com/apify/crawlee/issues/2974)





## [3.13.7](https://github.com/apify/crawlee/compare/v3.13.6...v3.13.7) (2025-06-06)

**Note:** Version bump only for package @crawlee/types





## [3.13.6](https://github.com/apify/crawlee/compare/v3.13.5...v3.13.6) (2025-06-05)

**Note:** Version bump only for package @crawlee/types





## [3.13.5](https://github.com/apify/crawlee/compare/v3.13.4...v3.13.5) (2025-05-20)

**Note:** Version bump only for package @crawlee/types





## [3.13.4](https://github.com/apify/crawlee/compare/v3.13.3...v3.13.4) (2025-05-14)


### Bug Fixes

* **core:** use short timeouts for periodic `KVS.setRecord` calls ([#2962](https://github.com/apify/crawlee/issues/2962)) ([d31d90e](https://github.com/apify/crawlee/commit/d31d90e5288ea80b3ed6ec4a75a4b8f87686a2c4))





## [3.13.3](https://github.com/apify/crawlee/compare/v3.13.2...v3.13.3) (2025-05-05)

**Note:** Version bump only for package @crawlee/types





## [3.13.2](https://github.com/apify/crawlee/compare/v3.13.1...v3.13.2) (2025-04-08)

**Note:** Version bump only for package @crawlee/types





## [3.13.1](https://github.com/apify/crawlee/compare/v3.13.0...v3.13.1) (2025-04-07)

**Note:** Version bump only for package @crawlee/types





# [3.13.0](https://github.com/apify/crawlee/compare/v3.12.2...v3.13.0) (2025-03-04)


### Bug Fixes

* Simplified RequestQueueV2 implementation ([#2775](https://github.com/apify/crawlee/issues/2775)) ([d1a094a](https://github.com/apify/crawlee/commit/d1a094a47eaecbf367b222f9b8c14d7da5d3e03a)), closes [#2767](https://github.com/apify/crawlee/issues/2767) [#2700](https://github.com/apify/crawlee/issues/2700)





## [3.12.2](https://github.com/apify/crawlee/compare/v3.12.1...v3.12.2) (2025-01-27)

**Note:** Version bump only for package @crawlee/types





## [3.12.1](https://github.com/apify/crawlee/compare/v3.12.0...v3.12.1) (2024-12-04)

**Note:** Version bump only for package @crawlee/types





# [3.12.0](https://github.com/apify/crawlee/compare/v3.11.5...v3.12.0) (2024-11-04)

**Note:** Version bump only for package @crawlee/types





## [3.11.5](https://github.com/apify/crawlee/compare/v3.11.4...v3.11.5) (2024-10-04)

**Note:** Version bump only for package @crawlee/types





## [3.11.4](https://github.com/apify/crawlee/compare/v3.11.3...v3.11.4) (2024-09-23)

**Note:** Version bump only for package @crawlee/types





## [3.11.3](https://github.com/apify/crawlee/compare/v3.11.2...v3.11.3) (2024-09-03)

**Note:** Version bump only for package @crawlee/types





## [3.11.2](https://github.com/apify/crawlee/compare/v3.11.1...v3.11.2) (2024-08-28)

**Note:** Version bump only for package @crawlee/types





## [3.11.1](https://github.com/apify/crawlee/compare/v3.11.0...v3.11.1) (2024-07-24)

**Note:** Version bump only for package @crawlee/types





# [3.11.0](https://github.com/apify/crawlee/compare/v3.10.5...v3.11.0) (2024-07-09)

**Note:** Version bump only for package @crawlee/types





## [3.10.5](https://github.com/apify/crawlee/compare/v3.10.4...v3.10.5) (2024-06-12)

**Note:** Version bump only for package @crawlee/types





## [3.10.4](https://github.com/apify/crawlee/compare/v3.10.3...v3.10.4) (2024-06-11)

**Note:** Version bump only for package @crawlee/types





## [3.10.3](https://github.com/apify/crawlee/compare/v3.10.2...v3.10.3) (2024-06-07)

**Note:** Version bump only for package @crawlee/types





## [3.10.2](https://github.com/apify/crawlee/compare/v3.10.1...v3.10.2) (2024-06-03)

**Note:** Version bump only for package @crawlee/types





## [3.10.1](https://github.com/apify/crawlee/compare/v3.10.0...v3.10.1) (2024-05-23)

**Note:** Version bump only for package @crawlee/types





# [3.10.0](https://github.com/apify/crawlee/compare/v3.9.2...v3.10.0) (2024-05-16)

**Note:** Version bump only for package @crawlee/types





## [3.9.2](https://github.com/apify/crawlee/compare/v3.9.1...v3.9.2) (2024-04-17)

**Note:** Version bump only for package @crawlee/types





## [3.9.1](https://github.com/apify/crawlee/compare/v3.9.0...v3.9.1) (2024-04-11)

**Note:** Version bump only for package @crawlee/types





# [3.9.0](https://github.com/apify/crawlee/compare/v3.8.2...v3.9.0) (2024-04-10)

**Note:** Version bump only for package @crawlee/types





## [3.8.2](https://github.com/apify/crawlee/compare/v3.8.1...v3.8.2) (2024-03-21)

**Note:** Version bump only for package @crawlee/types





## [3.8.1](https://github.com/apify/crawlee/compare/v3.8.0...v3.8.1) (2024-02-22)

**Note:** Version bump only for package @crawlee/types





# [3.8.0](https://github.com/apify/crawlee/compare/v3.7.3...v3.8.0) (2024-02-21)


### Features

* `KeyValueStore.recordExists()` ([#2339](https://github.com/apify/crawlee/issues/2339)) ([8507a65](https://github.com/apify/crawlee/commit/8507a65d1ad079f64c752a6ddb1d8fac9b494228))





## [3.7.3](https://github.com/apify/crawlee/compare/v3.7.2...v3.7.3) (2024-01-30)

**Note:** Version bump only for package @crawlee/types





## [3.7.2](https://github.com/apify/crawlee/compare/v3.7.1...v3.7.2) (2024-01-09)

**Note:** Version bump only for package @crawlee/types





## [3.7.1](https://github.com/apify/crawlee/compare/v3.7.0...v3.7.1) (2024-01-02)

**Note:** Version bump only for package @crawlee/types





# [3.7.0](https://github.com/apify/crawlee/compare/v3.6.2...v3.7.0) (2023-12-21)

**Note:** Version bump only for package @crawlee/types





## [3.6.2](https://github.com/apify/crawlee/compare/v3.6.1...v3.6.2) (2023-11-26)

**Note:** Version bump only for package @crawlee/types





## [3.6.1](https://github.com/apify/crawlee/compare/v3.6.0...v3.6.1) (2023-11-15)

**Note:** Version bump only for package @crawlee/types





# [3.6.0](https://github.com/apify/crawlee/compare/v3.5.8...v3.6.0) (2023-11-15)

**Note:** Version bump only for package @crawlee/types





## [3.5.8](https://github.com/apify/crawlee/compare/v3.5.7...v3.5.8) (2023-10-17)

**Note:** Version bump only for package @crawlee/types





## [3.5.7](https://github.com/apify/crawlee/compare/v3.5.6...v3.5.7) (2023-10-05)

**Note:** Version bump only for package @crawlee/types





## [3.5.6](https://github.com/apify/crawlee/compare/v3.5.5...v3.5.6) (2023-10-04)

**Note:** Version bump only for package @crawlee/types





## [3.5.5](https://github.com/apify/crawlee/compare/v3.5.4...v3.5.5) (2023-10-02)

**Note:** Version bump only for package @crawlee/types





## [3.5.4](https://github.com/apify/crawlee/compare/v3.5.3...v3.5.4) (2023-09-11)

**Note:** Version bump only for package @crawlee/types





## [3.5.3](https://github.com/apify/crawlee/compare/v3.5.2...v3.5.3) (2023-08-31)

**Note:** Version bump only for package @crawlee/types





## [3.5.2](https://github.com/apify/crawlee/compare/v3.5.1...v3.5.2) (2023-08-21)

**Note:** Version bump only for package @crawlee/types





## [3.5.1](https://github.com/apify/crawlee/compare/v3.5.0...v3.5.1) (2023-08-16)

**Note:** Version bump only for package @crawlee/types





# [3.5.0](https://github.com/apify/crawlee/compare/v3.4.2...v3.5.0) (2023-07-31)


### Features

* **basic-crawler:** allow configuring the automatic status message ([#2001](https://github.com/apify/crawlee/issues/2001)) ([3eb4e4c](https://github.com/apify/crawlee/commit/3eb4e4c558b4bc0673fbff75b1db19c46004a1da))





## [3.4.2](https://github.com/apify/crawlee/compare/v3.4.1...v3.4.2) (2023-07-19)

**Note:** Version bump only for package @crawlee/types





## [3.4.1](https://github.com/apify/crawlee/compare/v3.4.0...v3.4.1) (2023-07-13)

**Note:** Version bump only for package @crawlee/types





# [3.4.0](https://github.com/apify/crawlee/compare/v3.3.3...v3.4.0) (2023-06-12)

**Note:** Version bump only for package @crawlee/types





## [3.3.3](https://github.com/apify/crawlee/compare/v3.3.2...v3.3.3) (2023-05-31)

**Note:** Version bump only for package @crawlee/types





## [3.3.2](https://github.com/apify/crawlee/compare/v3.3.1...v3.3.2) (2023-05-11)


### Features

* RQv2 memory storage support ([#1874](https://github.com/apify/crawlee/issues/1874)) ([049486b](https://github.com/apify/crawlee/commit/049486b772cc2accd2d2d226d8c8726e5ab933a9))





## [3.3.1](https://github.com/apify/crawlee/compare/v3.3.0...v3.3.1) (2023-04-11)

**Note:** Version bump only for package @crawlee/types





# [3.3.0](https://github.com/apify/crawlee/compare/v3.2.2...v3.3.0) (2023-03-09)


### Bug Fixes

* **MemoryStorage:** RequestQueue#handledRequestCount should update ([#1817](https://github.com/apify/crawlee/issues/1817)) ([a775e4a](https://github.com/apify/crawlee/commit/a775e4afea20d0b31492f44b90f61b6a903491b6)), closes [#1764](https://github.com/apify/crawlee/issues/1764)


### Features

* add basic support for `setStatusMessage` ([#1790](https://github.com/apify/crawlee/issues/1790)) ([c318980](https://github.com/apify/crawlee/commit/c318980ec11d211b1a5c9e6bdbe76198c5d895be))
* move the status message implementation to Crawlee, noop in storage ([#1808](https://github.com/apify/crawlee/issues/1808)) ([99c3fdc](https://github.com/apify/crawlee/commit/99c3fdc18030b7898e6b6d149d6d94fab7881f09))





## [3.2.2](https://github.com/apify/crawlee/compare/v3.2.1...v3.2.2) (2023-02-08)

**Note:** Version bump only for package @crawlee/types





## [3.2.1](https://github.com/apify/crawlee/compare/v3.2.0...v3.2.1) (2023-02-07)

**Note:** Version bump only for package @crawlee/types





# [3.2.0](https://github.com/apify/crawlee/compare/v3.1.4...v3.2.0) (2023-02-07)


### Features

* **MemoryStorage:** read from fs if persistStorage is enabled, ram only otherwise ([#1761](https://github.com/apify/crawlee/issues/1761)) ([e903980](https://github.com/apify/crawlee/commit/e9039809a0c0af0bc086be1f1400d18aa45ae490))





## 3.1.2 (2022-11-15)

**Note:** Version bump only for package @crawlee/types





## 3.1.1 (2022-11-07)

**Note:** Version bump only for package @crawlee/types





# 3.1.0 (2022-10-13)

**Note:** Version bump only for package @crawlee/types





## [3.0.4](https://github.com/apify/crawlee/compare/v3.0.3...v3.0.4) (2022-08-22)

**Note:** Version bump only for package @crawlee/types
