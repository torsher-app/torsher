# Changelog

## 1.12.0 (2026-12-22)

### Features

- **server:** schedule indexer search requests round-robin (#299) ([c418b68](https://github.com/torsher-app/torsher/commit/c418b6814dfdf7b2db6bc2a66f9b3bfd92144319))
- **guests:** add QR codes for TV pairing and invitations (#297) ([d30df2a](https://github.com/torsher-app/torsher/commit/d30df2a59f5b38d177ade22764ce0e60cb5609b3))
- **web:** adapt panel shell, filters, and overlays for mobile portrait and landscape (#296) ([9c00c04](https://github.com/torsher-app/torsher/commit/9c00c040ae9bcc5737c51015c48479e2da738236))
- **tv:** add fullscreen toggle and mobile landscape lock to browser player (#294) ([38c435a](https://github.com/torsher-app/torsher/commit/38c435ac223fbca07706e415a4a14cac32cfafc0))
- **torrents:** manual torrent playback and TV watch while downloading (#293) ([0eaafe6](https://github.com/torsher-app/torsher/commit/0eaafe65831c4bf3107b83b3bb57a8b186eea87d))
- **web:** improve download card file selection and layout (#290) ([d4f0855](https://github.com/torsher-app/torsher/commit/d4f085543fd90fe1a5071435e15f3ea65c5bcad0))

### Bug Fixes

- **torrents:** separate tracker errors and recover rejected private torrents (#303) ([4b87287](https://github.com/torsher-app/torsher/commit/4b87287e5e5253a0c029ed2fc432837d44330ebc))
- **backups:** reject protected backup directories before disk usage check (#302) ([1fc288c](https://github.com/torsher-app/torsher/commit/1fc288c9e5cdd87526990a51faadc4ab32345617))
- **tv:** fall back to hls when direct audio codec fails (#301) ([b4a42b2](https://github.com/torsher-app/torsher/commit/b4a42b2291c1a58674bebe59143348ae37e615b6))
- **release-parser:** parse SxxExx episode tokens with dash-separated title (#300) ([32fbe5f](https://github.com/torsher-app/torsher/commit/32fbe5f240b41d789212e3368a5f46457a263219))
- **tv:** align guest login and TV pairing screens with showcase UI tokens (#295) ([e73483e](https://github.com/torsher-app/torsher/commit/e73483e1fcbe13804d1a15ebe6283088a110726e))
- **server:** stop ffmpeg frame leak and align fps rounding (#292) ([e911987](https://github.com/torsher-app/torsher/commit/e9119873be6e8c4b49a332f7605729faef798ece))

### Other

- docs(readme,site): refresh README, landing mockups, and demo artwork (#305) ([9ae9bda](https://github.com/torsher-app/torsher/commit/9ae9bdac19f3c6d45fd4349e97351f77b641cf01))

## 1.11.0 (2026-12-07)

### Features

- **i18n:** add Simplified Chinese locale (#285) ([8a119c4](https://github.com/torsher-app/torsher/commit/8a119c47ad583a464979d87e4aad9137dac8fdcf))
- **tv:** support watch together on Android TV and webOS (#288) ([91e911f](https://github.com/torsher-app/torsher/commit/91e911fce5b3ce289977f4eb8bbea879182459e2))
- **follow:** support anime episode numbering (#286) ([0d00e25](https://github.com/torsher-app/torsher/commit/0d00e25fd49d93f02bd43e94b51b0d0cfd23e510))
- **playback:** add Home Assistant playback webhooks (#284) ([24c156c](https://github.com/torsher-app/torsher/commit/24c156ca7a0ad45d755bb414c6600939afa83a93))
- **mine:** add shared watchlist matching (#282) ([7f2a2b4](https://github.com/torsher-app/torsher/commit/7f2a2b4af5dc81675fdb84103f156f8cdc6226f7))
- **watch-together:** add synchronized library playback (#280) ([7fbe115](https://github.com/torsher-app/torsher/commit/7fbe115c8e807a8b46e991426de41eb56e3c605b))
- **guest-access:** add invited accounts and media requests (#279) ([55d2068](https://github.com/torsher-app/torsher/commit/55d2068743b91ca5d15567b780c4b116078e48ae))
- **storage:** notify Plex and Jellyfin of library changes (#276) ([1cf11a4](https://github.com/torsher-app/torsher/commit/1cf11a4ea66c45e70ddcd093fb89d1c316faa69d))
- **mine:** sync public MDBList lists into watch later (#275) ([8da19a9](https://github.com/torsher-app/torsher/commit/8da19a92b80f1ec1c45e3a754b0c29559455bbb8))
- **profiles:** sync watch history with Simkl and import from Jellyfin (#274) ([c0ea7d6](https://github.com/torsher-app/torsher/commit/c0ea7d6844a230bcd8ede32f1b23dd3a4e2d88a9))
- **follow:** import monitored titles from Sonarr and Radarr (#273) ([5361201](https://github.com/torsher-app/torsher/commit/5361201c46daacbf90859cf10ef18631a0701d2c))

### Bug Fixes

- **ui:** resolve showcase focus/layout, panel dialogs, and i18n issues (#289) ([7a6ee53](https://github.com/torsher-app/torsher/commit/7a6ee530e55960908b8f0fcf7cc9a45570ada2f5))
- **tv:** clarify the watch together menu entry (#283) ([5752a6b](https://github.com/torsher-app/torsher/commit/5752a6ba9bd955825f9d0145960416e6e5e10f3c))
- **engine:** prioritize peer connections for active downloads (#278) ([56e8b03](https://github.com/torsher-app/torsher/commit/56e8b034e26f1142ce6ae481b809ebd1ce1a4884))
- **library:** inherit titles for updated season packs (#277) ([84953c3](https://github.com/torsher-app/torsher/commit/84953c394c8af1cf354a942208d8d5006cf872e6))

### Other

- **backups:** stabilize restore checks in CI (#281) ([0d84565](https://github.com/torsher-app/torsher/commit/0d845651f407b2097eb57521f973a20aa85635be))

## 1.10.0 (2026-11-27)

### Features

- **usenet:** integrate Newznab and SABnzbd downloads (#272) ([3f65235](https://github.com/torsher-app/torsher/commit/3f65235007c5e9ea45a0d6649df2cbe1bb0250e6))
- **storage:** add title-based disk cleanup (#271) ([36129bc](https://github.com/torsher-app/torsher/commit/36129bcb0a2ceb567d71df654d5dbbf0f426c896))
- **addons:** support external HTTP add-ons (#269) ([3cdd67f](https://github.com/torsher-app/torsher/commit/3cdd67fe745e5d14469c1360e6c85dc70bd88efa))
- **subtitles:** add subtitle manager and playback controls (#268) ([13c2f1c](https://github.com/torsher-app/torsher/commit/13c2f1cd5f23a3cf34122ff46b53ff0343ca0b9a))
- **torrents:** support private tracker seeding requirements (#267) ([37a34ea](https://github.com/torsher-app/torsher/commit/37a34ea50cf083baf4d8b5bc75d2fad0276b6538))
- **torrents:** add guarded network interface binding (#266) ([a0a6e9b](https://github.com/torsher-app/torsher/commit/a0a6e9b527f11cd393836da67cf2c237fcf4c279))

### Bug Fixes

- **storage:** reduce CPU usage during torrent reconciliation (#270) ([f796109](https://github.com/torsher-app/torsher/commit/f7961096106f031861f003c4c7f69f662c3d5d42))

## 1.9.0 (2026-11-24)

### Features

- **mine:** add personal viewing space (#256) ([8cf154c](https://github.com/torsher-app/torsher/commit/8cf154c27bffd2c05a41f8e9681f2032a360a118))
- **tv:** add title page links to playback card menus (#208) ([f53e363](https://github.com/torsher-app/torsher/commit/f53e3637d6985ead203e595569be14d620c89d81))

### Bug Fixes

- **webos:** recover from transient startup connection failures (#264) ([0db5876](https://github.com/torsher-app/torsher/commit/0db587612db3fc8684886fe825d48c871542f098))
- **tv:** clarify torrent counters (#263) ([aee208f](https://github.com/torsher-app/torsher/commit/aee208fb54cfd142003c3b1e98ec1fc1a0c740bc))
- **server:** retry paused indexers on manual refresh (#261) ([bc2609e](https://github.com/torsher-app/torsher/commit/bc2609ee4a60940cd487100ddde934cb72e9990e))
- **mine:** restore section counters (#259) ([517408a](https://github.com/torsher-app/torsher/commit/517408af20f3bf120954182fe697ea9eacc94bc3))
- **tv:** align Mine controls and headers (#258) ([bf10c05](https://github.com/torsher-app/torsher/commit/bf10c05237f8fdba5b4cb0503f0d33f3a58faff6))
- **tv:** unify Mine undo navigation (#257) ([0e11cb7](https://github.com/torsher-app/torsher/commit/0e11cb7e283dc6b60476b0b1fbaba5a9487a9cab))
- **server:** align HLS segments with decoded video (#255) ([e5b76e1](https://github.com/torsher-app/torsher/commit/e5b76e19c5d1495c2828b9419a09ee33f5516566))
- resolve storage, playback and state regressions (#254) ([f7190b8](https://github.com/torsher-app/torsher/commit/f7190b8354a72841b1c3280db153572592469fc5))
- **follow:** restore missing library files on topic refresh (#251) ([0cd2918](https://github.com/torsher-app/torsher/commit/0cd291849935281a67701d532a988f10e281afc6))
- **storage:** use fundamental blocks for disk capacity (#253) ([e78dd01](https://github.com/torsher-app/torsher/commit/e78dd01f8ce049ae9eaf3878e3e2b675215c46b6))
- **tv:** use exact watched file metadata in history captions (#250) ([5b8055c](https://github.com/torsher-app/torsher/commit/5b8055c0827dd080a849dbb8b120fe624c7a21d6))
- **playback:** align HLS segments with source time (#249) ([6affeff](https://github.com/torsher-app/torsher/commit/6affeff0e15ad61baf759d63813b6b6a91aa2441))
- **playback:** reject out-of-order progress saves (#248) ([0482e26](https://github.com/torsher-app/torsher/commit/0482e26b275b5094c604d4bbbc3fbe2d959fd28d))
- **overview:** isolate unavailable disk metrics (#246) ([67de785](https://github.com/torsher-app/torsher/commit/67de78536bbcecff02292ea89da74670f9700f47))
- **tv:** preserve retryable source file-list failures (#247) ([82e5ba9](https://github.com/torsher-app/torsher/commit/82e5ba94ade77bef4f28483ca61726e8e1cff397))
- **web:** report TMDB key check transport failures (#245) ([bab5069](https://github.com/torsher-app/torsher/commit/bab506935b54164e9744a928be383f01c38b65a4))
- **network:** invalidate checks after route changes (#244) ([2724fd9](https://github.com/torsher-app/torsher/commit/2724fd91b909c74bea84574167bf7ab6d6337b4f))
- **tv:** count unique library episodes per season (#242) ([10041d0](https://github.com/torsher-app/torsher/commit/10041d01b71fed912aa0dfcacf7495565c8d262d))
- **server:** preserve torrent pause during episode upgrades (#243) ([35e667b](https://github.com/torsher-app/torsher/commit/35e667b7cb2158d687180efb6827dadb90604c16))
- **tv:** distinguish transient catalog failures (#241) ([ff307c9](https://github.com/torsher-app/torsher/commit/ff307c9ef9d7b84bd0b71982eb3517ac47899875))
- **tv:** reject direct playback without video dimensions (#239) ([ca48cd7](https://github.com/torsher-app/torsher/commit/ca48cd7448c6cb40ea491cf9fb45735e3d6069b5))
- **follow:** distinguish picked releases in upgrade explanations (#238) ([c586f90](https://github.com/torsher-app/torsher/commit/c586f90d68d7fc86c6668743210ace1d4426ecf2))
- **media:** merge short terminal HLS segments (#237) ([5901f34](https://github.com/torsher-app/torsher/commit/5901f3463edf2006e726fae31fc06d8ab4bcc660))
- **tv:** ignore media updates after player exit (#236) ([77c8eeb](https://github.com/torsher-app/torsher/commit/77c8eebe79212288879c1f68b1f116f650efd83c))
- **web:** reset notification provider defaults completely (#235) ([b475a02](https://github.com/torsher-app/torsher/commit/b475a029a7eeabfbdc1620415d14ffacc04bd049))
- **web:** preserve string values in notification channel fields (#233) ([8f1e186](https://github.com/torsher-app/torsher/commit/8f1e186c81659fcba683597b63da5a0cfb16d07c))
- **web:** refresh idle backup status while visible (#231) ([6027de0](https://github.com/torsher-app/torsher/commit/6027de052a89d9701d2972a844e3c4ef011f776f))
- **tv:** account for playback speed in end time (#230) ([b9b9e0f](https://github.com/torsher-app/torsher/commit/b9b9e0fc5f45a67a52453870a9f8018387d5b169))
- **server:** reject invalid Torznab search response structure (#232) ([237b954](https://github.com/torsher-app/torsher/commit/237b95448324955f5d7bd228b56259c8cfa7245b))
- **maintenance:** cancel intact staged intents after policy changes (#229) ([e981ea1](https://github.com/torsher-app/torsher/commit/e981ea1f7b80974c60fa54b1fefa34b150cb388d))
- **transfer:** count unique titles in profile import results (#228) ([a00aba3](https://github.com/torsher-app/torsher/commit/a00aba3d68877d1bb6159102d146a794727cc204))
- **storage:** classify isolated torrents under the current root (#227) ([8d46c32](https://github.com/torsher-app/torsher/commit/8d46c3275c75c77538542bfbf1efdb600ab23878))
- **backups:** expose critical fallback safety copies (#225) ([71e873b](https://github.com/torsher-app/torsher/commit/71e873becd9789e09e3c2d7828d77f674a84cbe0))
- **storage:** account for hardlinks in deletion estimates (#224) ([eb26c52](https://github.com/torsher-app/torsher/commit/eb26c52e53b71e0f49011c81b692223d74b995be))
- **transfer:** clarify file position export scope (#220) ([1b29947](https://github.com/torsher-app/torsher/commit/1b29947a6fc26297b467e0974de75dbb806b7aa0))
- **tv:** synchronize personal state and playback updates (#223) ([958cd2a](https://github.com/torsher-app/torsher/commit/958cd2a34f0ec34e5280237d64990a2f1ad06817))
- **library:** rebind existing hardlinks after readding torrents (#222) ([bf4c32c](https://github.com/torsher-app/torsher/commit/bf4c32cb6316dffaeb58196ad23f6b5b648177d8))
- **profiles:** keep history counts and metadata failures consistent (#221) ([45fb0aa](https://github.com/torsher-app/torsher/commit/45fb0aa6541960383193409e2415e80e9a68ad41))
- **storage:** include previous folders in move previews (#219) ([4fc4924](https://github.com/torsher-app/torsher/commit/4fc4924a15c6e258bd58885ebce025f2ce674f9e))
- **web:** sync untouched download selection with server (#218) ([53ae83a](https://github.com/torsher-app/torsher/commit/53ae83a920943f0d5fe1bc394bb30455d8414a92))
- **tv:** refresh viewer profile before navigation (#216) ([0465efd](https://github.com/torsher-app/torsher/commit/0465efdff6082778b756c17b277da5b2fba70a0a))
- **sources:** exclude missing indexers from check summary (#217) ([2ce134e](https://github.com/torsher-app/torsher/commit/2ce134eeb3917cafc97e5943d10e152615cb967f))
- **web:** keep folder dialog actions visible (#215) ([3860692](https://github.com/torsher-app/torsher/commit/386069297640a79093a3c5a00fe337d77376b730))
- **release-parser:** exclude audio scores from video sources (#214) ([8513eb9](https://github.com/torsher-app/torsher/commit/8513eb93d7441b5af43e6ce9a1b02aa2813269b9))
- **web:** refresh open follow search details (#213) ([6c9c3a7](https://github.com/torsher-app/torsher/commit/6c9c3a75a2438b95ba1c46549f0931f0d1e55d94))
- **tracker:** prevent phantom episodes in completed and older seasons (#212) ([518271a](https://github.com/torsher-app/torsher/commit/518271a2ea267f4e3bce4e25c6cd6df9262e0690))
- **progress:** resume imported watch positions without source references (#211) ([76d29ef](https://github.com/torsher-app/torsher/commit/76d29ef4375af2a4ac71710a1cf0f3ea7b91be2c))
- **library:** retry pending file recognition after scans (#210) ([24e03be](https://github.com/torsher-app/torsher/commit/24e03be92c5d034fd187834f110fc937ccd8cf8d))
- **home:** preserve personal rows without TMDB (#209) ([65932d5](https://github.com/torsher-app/torsher/commit/65932d521099750e8040e7ba53b7506131cb5e1a))
- **playback:** keep playback statistics current across restarts (#205) ([924fa00](https://github.com/torsher-app/torsher/commit/924fa006faa4159f3c3e594dd8ec8c2a228687e8))
- **tv:** restore single timer buffer indicator (#204) ([3f9314e](https://github.com/torsher-app/torsher/commit/3f9314e6e1eaefa5f98072a33c1d7d8d900bc07e))
- **tv:** restore screensaver protection after interruptions (#203) ([a01777d](https://github.com/torsher-app/torsher/commit/a01777da7c80921ddfc3524667c3f48e2b4f9d3c))

### Other

- **tv:** cover focus after removing a Mine card (#240) ([44ae295](https://github.com/torsher-app/torsher/commit/44ae2950659849fc00737cafef41b81ecb866948))
- **tv:** cover cached mine refresh after playback (#234) ([75b7d2f](https://github.com/torsher-app/torsher/commit/75b7d2f4f7ce02ad402ecf04a24c574cea8daefc))
- **tv:** cover personal rating after profile selection (#226) ([543b140](https://github.com/torsher-app/torsher/commit/543b14089f225dedf8292e7fd1dbd7b0bd86bb68))

## 1.8.0 (2026-11-14)

### Features

- **network:** add device and server speed checks (#202) ([e731519](https://github.com/torsher-app/torsher/commit/e731519dedf6f57a8587696a760bbc2b38e3e14c))
- **tv:** show playback download and buffer statistics (#198) ([6713f5d](https://github.com/torsher-app/torsher/commit/6713f5dba7a6a17bcecbd69d69d961b9fcb6a93d))
- **diagnostics:** capture playback network and buffer snapshots (#197) ([0b6493b](https://github.com/torsher-app/torsher/commit/0b6493bae242f36a8c3ce2f8f4c79d4d20e4613f))

### Bug Fixes

- **playback:** calculate verified buffer from Matroska cues (#201) ([3decd1f](https://github.com/torsher-app/torsher/commit/3decd1faa5bbd6611f501b91ad9101a779329320))
- **sources:** correct resolution labels and source switching (#200) ([6cc7e8d](https://github.com/torsher-app/torsher/commit/6cc7e8d37fb52bcf448592e3f69534342eb36fd0))
- **sources:** support separate indexer manager browser URLs (#199) ([8fe65f1](https://github.com/torsher-app/torsher/commit/8fe65f1c4028783048349fae958c068f3a125cfe))
- **tv:** preserve back navigation after pointer activity (#196) ([0013414](https://github.com/torsher-app/torsher/commit/0013414e585323defb554acb8ca874c7f1467c13))

## 1.7.0 (2026-11-11)

### Features

- **web:** preview catalog titles before matching (#191) ([800f5a2](https://github.com/torsher-app/torsher/commit/800f5a2a7b4f0edb308118075db44da8d8ec712d))
- **mine:** add ratings and watched title imports (#190) ([0528df9](https://github.com/torsher-app/torsher/commit/0528df99970bbab0209f6c5e9a3a7454f363520b))
- **downloads:** improve card actions and file priority controls (#187) ([4b316ae](https://github.com/torsher-app/torsher/commit/4b316ae3417706ced81d85d50d9a5f1c97d53de5))

### Bug Fixes

- **tv:** cancel stale playback launches (#194) ([75d08c0](https://github.com/torsher-app/torsher/commit/75d08c0c462bb9f1d07e718022f0ed1482e76578))
- **logs:** redact keys in JSON-escaped query strings (#193) ([08fd40b](https://github.com/torsher-app/torsher/commit/08fd40ba6c4e6b5d269d75e7a673f7862eb5572d))
- **tv:** ignore stationary pointer events in player (#192) ([cc96f2e](https://github.com/torsher-app/torsher/commit/cc96f2e9dd2ef70d3b428e122a0bfbbd2a84aa2e))
- **web:** search imported ratings by title without appending year (#189) ([4434e6b](https://github.com/torsher-app/torsher/commit/4434e6bdf147e4fbea8284eb768474e102943072))
- **tv:** compact showcase sections and title pages (#188) ([1055bda](https://github.com/torsher-app/torsher/commit/1055bdad9112d25328197de0fc4c26f700d58b1c))

## 1.6.0 (2026-11-08)

### Features

- **diagnostics:** trace subsystem failures by id (#186) ([d3345c8](https://github.com/torsher-app/torsher/commit/d3345c8ae55a562b0cb52854aa73bff160cbafb6))
- **home:** prioritize personal viewing and compact hero (#184) ([be2e7be](https://github.com/torsher-app/torsher/commit/be2e7be95282da02ba812bfdc5b62b7b62246ea0))
- **automation:** add topic polling, source cookies and age limits (#185) ([ef6937a](https://github.com/torsher-app/torsher/commit/ef6937a4076e0bf619ad294568bcb61e9585ec91))
- **follow:** add searchable studio selection (#183) ([6bf3b68](https://github.com/torsher-app/torsher/commit/6bf3b688a3a9c455cb705d885b3fd24a85a011dc))

### Bug Fixes

- **playback:** prevent torrent storage crash loops (#179) ([2d29bad](https://github.com/torsher-app/torsher/commit/2d29bad702eb4d9550ca814333b1f0ebd56e9db7))
- **tv:** distinguish peer discovery from playback failures (#182) ([d78cf38](https://github.com/torsher-app/torsher/commit/d78cf380c6bc192a9f8373ee72031b526a5a3647))
- **tv:** align content screens to the safe area (#181) ([7136ce4](https://github.com/torsher-app/torsher/commit/7136ce4f1f0a0fa8676d04b5478c04189d0ecefd))
- **tv:** remove track panel hint (#180) ([97f37d4](https://github.com/torsher-app/torsher/commit/97f37d424af38e49ff7632bc3c45906d2dcf887b))

## 1.5.2 (2026-11-08)

### Bug Fixes

- **dev:** isolate branch stand cookies by hostname (#178) ([8128f96](https://github.com/torsher-app/torsher/commit/8128f9642f97fbdd22b9d688c18302319b3d41b4))
- **tv:** return to source picker after switching (#177) ([297259b](https://github.com/torsher-app/torsher/commit/297259bd9946e5694e61c6bfd75324e93d38a78b))

## 1.5.1 (2026-11-07)

### Bug Fixes

- **playback:** preserve source and track choices across navigation (#176) ([e4b1ac6](https://github.com/torsher-app/torsher/commit/e4b1ac68fe0cf8d6e0f5cf6948d68dffdb0d2991))
- **tv:** preserve source and voice across episode switches (#174) ([7e51d64](https://github.com/torsher-app/torsher/commit/7e51d6456e67056912f3819e03c5fc1427f498a7))

## 1.5.0 (2026-11-05)

### Features

- **diagnostics:** add local viewer diagnostics and support reports (#172) ([95a04b3](https://github.com/torsher-app/torsher/commit/95a04b3a886ec3b4a10942abb7b6673bd9ed14ab))
- **tv:** add episode actions and resume season selection (#170) ([6b97343](https://github.com/torsher-app/torsher/commit/6b97343128e5d23d161061206021cd5f7238d676))
- **overview:** show file cache in memory usage (#168) ([f595577](https://github.com/torsher-app/torsher/commit/f5955779721682f19c1b71c27afea2a38cc1923e))

### Bug Fixes

- **follow:** make voice selection explicit across clients (#171) ([3c9ff90](https://github.com/torsher-app/torsher/commit/3c9ff90e3bd004f79f6c2994c7bf4e84e01fef12))
- **playback:** preserve episode order and confirm quality downgrades (#169) ([9170680](https://github.com/torsher-app/torsher/commit/917068076f415715ea27e2df424f96d7aa4cfb3c))

### Other

- **diagnostics:** set timeout for checkpoint budget scenario (#173) ([497ba6e](https://github.com/torsher-app/torsher/commit/497ba6e7adfa329533356f959dcd151ef6634a75))

## 1.4.0 (2026-11-04)

### Features

- **overview:** show container load and resource history (#164) ([6521547](https://github.com/torsher-app/torsher/commit/6521547bf76c1e363d789e05b60a772db6858577))
- **server:** log background intro and credits analysis (#161) ([3e70925](https://github.com/torsher-app/torsher/commit/3e70925063b4b01aac1f6ef11a97c3bd6c12de10))

### Bug Fixes

- **server:** align intro timestamps and reject stale segments (#167) ([124463b](https://github.com/torsher-app/torsher/commit/124463be4101b2ec7d5cb97d122bb8673aba35b4))
- **tv:** prioritize the next episode card during credits (#165) ([d47f23d](https://github.com/torsher-app/torsher/commit/d47f23dfffd9b064ef3a64e8cc37180bdb33001e))
- **tv:** continue playback from downloaded episodes (#166) ([2326265](https://github.com/torsher-app/torsher/commit/232626505c3cc3d2531fba1e923b24d669910a8e))

### Other

- **server:** batch inserts in the Jellyfin library scale test (#162) ([cd82fdb](https://github.com/torsher-app/torsher/commit/cd82fdb7fd524b3e130fb12b99a183c4c72b43b7))

## 1.3.0 (2026-11-04)

### Features

- **server:** add Jellyfin-compatible library playback (#159) ([8e6df0c](https://github.com/torsher-app/torsher/commit/8e6df0c3039c95ae0d2eaacf4519be0ccbc0bb8b))
- **library:** add retention rules for watched downloads (#157) ([326f2cc](https://github.com/torsher-app/torsher/commit/326f2cc17b0d4056857fe292a5c73cf26dea8c8b))
- **player:** add detected intro and credits skipping (#156) ([6d4f9b0](https://github.com/torsher-app/torsher/commit/6d4f9b0524b0b6cacde792552e29e4a271929f54))
- **sources:** add configurable source selection presets (#154) ([63c99df](https://github.com/torsher-app/torsher/commit/63c99df8555651c4954868e8c29651e6212787e7))
- **library:** generate cached video previews (#151) ([c0df7c1](https://github.com/torsher-app/torsher/commit/c0df7c1296a8703041ed52bd69a457abace8fb68))
- **downloads:** download episodes in order with file priorities (#147) ([5f7b42c](https://github.com/torsher-app/torsher/commit/5f7b42cc32df237258ae5a991a6f66542ab53651))
- **web:** add notification history with filters ([1c824eb](https://github.com/torsher-app/torsher/commit/1c824eb6ae53fb5329a1e00ceb8cfd1eaae845df))

### Bug Fixes

- **web:** align control heights in library and transfer forms (#158) ([1c5aa1b](https://github.com/torsher-app/torsher/commit/1c5aa1b689ec622412d51fd44527cde613dd55d8))
- **library:** let viewers choose video versions (#155) ([2f737c6](https://github.com/torsher-app/torsher/commit/2f737c608e2c03041f28c350f028a5a94d8ae1b3))
- **sources:** improve source discovery and matching (#153) ([e5b7838](https://github.com/torsher-app/torsher/commit/e5b7838e40ece8f8e400319a821fa9971707138e))
- **tv:** recover failed continue card images (#150) ([97f893b](https://github.com/torsher-app/torsher/commit/97f893b30d00437250af8a776b2263053059dc35))

## 1.2.0 (2026-10-30)

### Features

- **sources:** rank sources and "Watch" by the audio language (#143) ([a291df3](https://github.com/torsher-app/torsher/commit/a291df311bcde7e80ae8d8e99c0c19589f738bfc))
- **follow:** choose the audio language for following (#142) ([1ce0ef3](https://github.com/torsher-app/torsher/commit/1ce0ef3755346b2e6043685b6255228f2f63f45f))
- **web:** name the episode in follow statuses in the panel (#141) ([49eb244](https://github.com/torsher-app/torsher/commit/49eb24460221b5cd0b6fee96102729e6dbd8137d))
- **tv:** name the episode in follow statuses and clarify follow rules (#140) ([083653b](https://github.com/torsher-app/torsher/commit/083653b3c7f331d4782f9b0b4a4f5195356ad359))
- **logs:** trace a playback case by torrent or session id (#135) ([c08dab4](https://github.com/torsher-app/torsher/commit/c08dab4cbb0d91be5de3278b073006bd5be3ae20))
- live panel and showcase demos on torsher.app (#131) ([c9eb8b9](https://github.com/torsher-app/torsher/commit/c9eb8b9f7bcda8b850e6dfd9fd8a6f6fb2a51de0))

### Bug Fixes

- **catalog:** find titles regardless of е and ё in search (#146) ([60b9b59](https://github.com/torsher-app/torsher/commit/60b9b59d3ffc983ad4f854e9238745ad2f5505f3))
- **web:** show the download arrow next to torrent speed (#145) ([670f69c](https://github.com/torsher-app/torsher/commit/670f69c888bf098fe822689808b13b2be339c309))
- **web:** show toasts at the top center (#144) ([275e337](https://github.com/torsher-app/torsher/commit/275e3374d093f529f91708398a2e3ab4a56e4230))
- **tv:** open sources from the top on a new visit (#139) ([38a27a2](https://github.com/torsher-app/torsher/commit/38a27a25f3da682b34e9c809a6f29a4069e147c5))
- **follow:** keep pending candidates in targeted search decisions (#138) ([b7d8d67](https://github.com/torsher-app/torsher/commit/b7d8d6786ae709050f4caba681f4b84875c185f5))
- **sources:** explain localhost and .local manager addresses (#137) ([96f9a15](https://github.com/torsher-app/torsher/commit/96f9a150047762b43d2639503467c591ae56bfc4))
- **player:** retry streams that received corrupt torrent pieces (#134) ([932b1e6](https://github.com/torsher-app/torsher/commit/932b1e6e2f39c0731a5b50acadeda22af48c74fe))
- **docker:** explain write errors when the container runs as a fixed user (#133) ([fd6dadd](https://github.com/torsher-app/torsher/commit/fd6dadd0bc5830660c31bfbdcdb84ccf7510dc0f))

### Other

- **install:** install on Unraid from Community Applications (#132) ([56b1633](https://github.com/torsher-app/torsher/commit/56b1633d01217fd3db347726961f98ae0f86a5e5))
- **server:** wait for the log file stream instead of a fixed sleep (#130) ([094b7a6](https://github.com/torsher-app/torsher/commit/094b7a6c56d3d7e5b82accb74e52313a310370a7))
- **docker-hub:** sync the repository overview from the repo (#129) ([fe3ef37](https://github.com/torsher-app/torsher/commit/fe3ef3721e9b0b56fa46928492032a33e5969ca0))
- **android-tv:** bundle third-party licenses in the APK (#127) ([8fc2c81](https://github.com/torsher-app/torsher/commit/8fc2c81a69a80beb61f076b220b61b47d3e6b318))

## 1.1.0 (2026-10-27)

### Features

- **downloads:** show upload speed and seeding cache in the list (#123) ([1f4ee25](https://github.com/torsher-app/torsher/commit/1f4ee251b5f82300630a0e83415f78b1f70cced1))
- **android-tv:** add the Android TV shell with a native player (#121) ([34a6c01](https://github.com/torsher-app/torsher/commit/34a6c0138d83dc80f36eb08c6b3763730c5bb261))
- **home:** link long rows to Mine and keep Continue fresh (#120) ([cdc3396](https://github.com/torsher-app/torsher/commit/cdc339676b047787684a9b0de53bcfab6dfd2f60))
- **auth:** sign in with a username instead of email (#117) ([aa26286](https://github.com/torsher-app/torsher/commit/aa262861fb9f085b247e5fd30416e6b2e6ebe3b0))

### Bug Fixes

- **tv:** scroll web grids from headers and keep their rows in view (#124) ([052a420](https://github.com/torsher-app/torsher/commit/052a420e2fb98703418ccc72e09e5f24f129293e))
- **server:** keep the watched mark when an episode is replayed (#119) ([b5f1166](https://github.com/torsher-app/torsher/commit/b5f1166833f450144edbc05149294dfeac8aee53))
- **engine:** wake stalled peer writers with a short keepalive (#116) ([418e5cc](https://github.com/torsher-app/torsher/commit/418e5cca9ef064fb1b252284dc99c24bda86a341))
- **tv:** show the title when a poster fails to load (#114) ([dd7c7ba](https://github.com/torsher-app/torsher/commit/dd7c7bab41f0f79b2e50cdd68c10b202fc942645))

## 1.0.0 (2026-10-26)

### Features

- **follow:** add notify-only mode and follow new episodes only (#103) ([5d15658](https://github.com/torsher-app/torsher/commit/5d156584e7d459e05b4df83f7287bdccb0dcb470))
- **tv:** treat the showcase as a media library without sources (#100) ([a6a12d3](https://github.com/torsher-app/torsher/commit/a6a12d3e0d48b2a8df433cfa502d7ae0bde600c6))
- **site:** build the landing page (#94) ([21c667e](https://github.com/torsher-app/torsher/commit/21c667e371422e65e791624d7fdb72ac844562c4))
- **follow:** notify about followed episodes and follow problems (#90) ([63fc5ed](https://github.com/torsher-app/torsher/commit/63fc5ed97347b051b189f345a0f722829594b679))
- **web:** add docs and donate links to the panel sidebar (#88) ([94c5cc2](https://github.com/torsher-app/torsher/commit/94c5cc2321f6af60c021526f4a65a79313b54334))
- **follow:** upgrade downloaded episodes and follow movie availability (#87) ([590bd78](https://github.com/torsher-app/torsher/commit/590bd78888dbb2d6fa81b3e2ef3edd562d3c0d13))
- **tv:** follow button, rules sheet, statuses and schedule (#86) ([0995df4](https://github.com/torsher-app/torsher/commit/0995df43d0eb07a091cf70dbbc20fd3f43d6f56f))
- **follow:** replace refreshed tracker topics in place (#83) ([b259988](https://github.com/torsher-app/torsher/commit/b259988c5a42b6b7f66ca1e779037f6535bba149))
- **follow:** panel for followed titles, activity and settings (#84) ([ea471d2](https://github.com/torsher-app/torsher/commit/ea471d2a9c5e0b3185381048f52fb0855c3c0b0c))
- **follow:** count tracker episodes ahead of TMDB as aired (#82) ([c1dc6a6](https://github.com/torsher-app/torsher/commit/c1dc6a687697c7b572cc51ae07de41acfd661d91))
- **follow:** read indexer feeds for followed titles (#80) ([e8b678f](https://github.com/torsher-app/torsher/commit/e8b678fb1d1720e26ddd34f464a1bfbf7958bb4d))
- **follow:** decide, grab and search for followed titles (#78) ([71ad576](https://github.com/torsher-app/torsher/commit/71ad57669be3a35ccc5d78ef9fcf29e834598966))
- **follow:** follow titles with profile subscriptions and wanted episodes (#77) ([56b6020](https://github.com/torsher-app/torsher/commit/56b6020536a266de3d24034abea2792e66ec7a29))
- **tv:** show franchise films on the movie page (#73) ([30edf5c](https://github.com/torsher-app/torsher/commit/30edf5c84e4b53d4009fd58c6471bad589d4bf29))
- **torrent:** torrent settings with stream-aware limits, queue and seeding rules (#66) ([ffda0e1](https://github.com/torsher-app/torsher/commit/ffda0e1fe40223159d75bd248c08085090a02c52))
- **tv:** keep button rows intact on long locales (#64) ([3992978](https://github.com/torsher-app/torsher/commit/39929783e0595a4717a40eeeeea86bc88c7e9b91))
- **dev:** add a branch stand for checking changes in a browser (#63) ([09694aa](https://github.com/torsher-app/torsher/commit/09694aae9201961910f9747e3d2c58574bf516eb))
- **transfer:** export viewer data and merge it into another server (#62) ([135b7ea](https://github.com/torsher-app/torsher/commit/135b7ea2050de730a9fffb07db56bae734e0b530))
- **tv:** open the full sources screen from the player (#61) ([d5d247a](https://github.com/torsher-app/torsher/commit/d5d247a585fe354f2cab2543b22bb1a0d8c5c5a8))
- **tv:** calm loading screen with a lamp-driven status and a fade into playback (#60) ([0e22573](https://github.com/torsher-app/torsher/commit/0e225731a0409545cfe47269de2540afd1f82af9))
- **web:** rename "Connect a TV" to "Connect a device" (#58) ([e5fd992](https://github.com/torsher-app/torsher/commit/e5fd9923bbd87527b55308754bde156f47d349ac))
- **tmdb:** ship the app key in the image from a CI secret (#56) ([a36c1df](https://github.com/torsher-app/torsher/commit/a36c1dffc6920023abd0801082083cd17f921bb2))
- **backups:** back up the database and restore it safely (#55) ([0f49d9a](https://github.com/torsher-app/torsher/commit/0f49d9ab00e56874d58ee05a319a6b9b080ac6c8))
- **storage:** choose downloads and library folders in the panel (#54) ([568ecbc](https://github.com/torsher-app/torsher/commit/568ecbc15ce759350c88ef8e4272c0aea0014918))
- add update checks and owner notifications (#53) ([cdd6fd3](https://github.com/torsher-app/torsher/commit/cdd6fd33d028cfff721dec1ef91ee1a15403365a))
- **media:** explain video acceleration in plain words in the panel (#52) ([a447553](https://github.com/torsher-app/torsher/commit/a4475532f59815d8e709158b5d3f567ff1533a0e))
- **profiles:** import own ratings and watchlist from IMDb, Letterboxd and Trakt (#51) ([79db744](https://github.com/torsher-app/torsher/commit/79db7449c5564c3d02d95e796a3e5351d76932f6))
- **tv:** show title facts and the full overview on the title page (#49) ([28099b6](https://github.com/torsher-app/torsher/commit/28099b676cd8d1d25b4eb4216e38bb4a1d2a4fe7))
- **library:** own library layout, connected folders and home videos (#45) ([d67193a](https://github.com/torsher-app/torsher/commit/d67193a52eed8cae16af6e1865453ffa9d58780d))
- **media:** transcode unsupported video to HLS H.264 (#44) ([8b45050](https://github.com/torsher-app/torsher/commit/8b45050db24a948cf70c50592d8a3e22b443a62e))
- **sources:** show release resolution with inferred and probed values (#43) ([144eed7](https://github.com/torsher-app/torsher/commit/144eed7ac17d2edb451d7e0ff3f1f18586772c6a))
- **tv:** add catalog with filters, title tag chips and themed home rows (#41) ([314b461](https://github.com/torsher-app/torsher/commit/314b461d77699b05f4cbbaf17cfc438d7e06f264))
- **tv:** add person pages, crew rows and people search (#40) ([4a7d143](https://github.com/torsher-app/torsher/commit/4a7d143ac3099c5d4fce3add7ced4e45025ab310))
- **tv:** continue watching row, next episode and player panels (#38) ([60f6047](https://github.com/torsher-app/torsher/commit/60f60471a2bf1e6980b9e629eab86d49ef6384ac))
- **ratings:** add IMDb ratings from the official dataset and rating providers (#37) ([3acc85e](https://github.com/torsher-app/torsher/commit/3acc85e99b3001b1035385b34caa02e680ec9020))
- add personal lists, ratings, collections and profile history (#36) ([cfdce69](https://github.com/torsher-app/torsher/commit/cfdce69ad939df1ee5f7ec9429a0de460a1b7573))
- **tv:** add screensaver, settings screen, query refinement and full episode list (#35) ([c337ad6](https://github.com/torsher-app/torsher/commit/c337ad6a8b7166dc6bc4c423cbfb6e153f35a52a))
- **tv:** pair by code, pick a profile with pin and speak its language (#34) ([85414dc](https://github.com/torsher-app/torsher/commit/85414dc968d4463e23eefc7f410b92aa4da3df50))
- **tv:** open single-file torrents and resume playback without extra steps (#33) ([73c3204](https://github.com/torsher-app/torsher/commit/73c3204bad7389dd1ab3316adc9bc65312069845))
- **tv:** turn the loader into the lamp mark and show peers on the player stage (#30) ([1a7e4d1](https://github.com/torsher-app/torsher/commit/1a7e4d18edf63d2aca0c471546863b7a5c705970))
- **logs:** add server journal and logs panel (#29) ([d871fee](https://github.com/torsher-app/torsher/commit/d871feeccedec3b0eb0a06262253cbcbd99b55d3))
- **playback:** recover stalled streams with watchdogs and retries (#28) ([7978d8a](https://github.com/torsher-app/torsher/commit/7978d8a9dfb4d780fdf937009d55b5aa416ce11f))
- **engine:** download a window ahead of playback instead of whole files (#27) ([d99a254](https://github.com/torsher-app/torsher/commit/d99a2547f24d74e7a380c278f448923ea096fd23))
- **tv:** watch flow through sources and files, player polish (#25) ([705b318](https://github.com/torsher-app/torsher/commit/705b318563bf700bfec295d740e4ca3da101cfd5))
- **player:** remux to hls with audio and subtitle tracks (#24) ([dc663b4](https://github.com/torsher-app/torsher/commit/dc663b4b1c808894b6f6a276c3824a59ccb696e5))
- **panel:** add overview page with issues and section tiles (#21) ([4a5c30e](https://github.com/torsher-app/torsher/commit/4a5c30e29bdcb46e3f818b05fe13444bc53c04b4))
- add setup wizard for storage, network and sources (#22) ([9c7e6d6](https://github.com/torsher-app/torsher/commit/9c7e6d6294bd76035b4ff16724ed5ab7e81bba14))
- **net:** route outgoing requests by host with proxies and DoH (#19) ([c9815dc](https://github.com/torsher-app/torsher/commit/c9815dc66bc4537d92c81a8659a8385230ce28f2))
- add viewer profiles and pair tvs by code (#18) ([239b839](https://github.com/torsher-app/torsher/commit/239b83947dbaf2255875cc79b6e43ea070fcfafa))
- change password and email, reset password from the command line (#17) ([ea5548d](https://github.com/torsher-app/torsher/commit/ea5548d68f05d1cebc4c4340d625aaa9120db41d))
- webos wrapper and smoother showcase on tv (#16) ([83a264e](https://github.com/torsher-app/torsher/commit/83a264e993917c9f2d3db5aac4f016674e4ea0e4))
- manage downloads and protect disk space with a cache limit (#15) ([81f1b1c](https://github.com/torsher-app/torsher/commit/81f1b1c26b0ee7587f3207372d98e2adf872e763))
- find releases for titles and watch from the showcase card (#14) ([7320abd](https://github.com/torsher-app/torsher/commit/7320abd0a879d39b3dd7b4e94291fac3d8e7a367))
- replace rqbit with an own go engine on anacrolix/torrent (#13) ([bc2f26f](https://github.com/torsher-app/torsher/commit/bc2f26f08a128af175c7a8e652e0a7645f6842ed))
- serve the clients from the server and ship a multi-arch docker image (#11) ([e163b4e](https://github.com/torsher-app/torsher/commit/e163b4eb366ca06e0a0e7bda6f840ac4d4ff8bb3))
- show copyright notice on the about screens ([c34b997](https://github.com/torsher-app/torsher/commit/c34b9978e04ba00c72e87865e83ceff3b73d8aec))
- watch torrents with rqbit engine, stream proxy and showcase player (#9) ([ffaeebe](https://github.com/torsher-app/torsher/commit/ffaeebe06e648b37904e549e69ff2c0e1eba4cef))
- **release-parser:** parse release titles and match files to episodes (#8) ([599ee60](https://github.com/torsher-app/torsher/commit/599ee60e8fe50a6180c470b30338e5baf5f8bede))
- **web:** panel design with inset sidebar, grouped sources list and settings (#7) ([4779fce](https://github.com/torsher-app/torsher/commit/4779fce4521b7cd8f8137e36246ae21b8d3a7adb))
- panel shell and torznab sources with a single owner account (#6) ([028236e](https://github.com/torsher-app/torsher/commit/028236eefdf498b010cc40c8b090d297a34081b6))
- title page and search by the showcase design (#5) ([60b4cd6](https://github.com/torsher-app/torsher/commit/60b4cd66581279b80869cd1d1eb259567bbd476b))
- showcase home with tmdb rows, hero and pointer navigation (#4) ([1063513](https://github.com/torsher-app/torsher/commit/1063513169cd3fdef0dd47da7b1266850fbe132b))
- tmdb catalog in the showcase (#1) ([8a5d05a](https://github.com/torsher-app/torsher/commit/8a5d05a556155ff771ae09d0963411e8f22f2978))
- **tv:** add showcase app with remote control navigation ([bdaaccd](https://github.com/torsher-app/torsher/commit/bdaaccd44fc8b3f51b3e9fcb59bc5364a4815b82))

### Bug Fixes

- **backups:** label backups with the data version and clarify the rollback steps (#106) ([b44ce8b](https://github.com/torsher-app/torsher/commit/b44ce8b064fed32186e5fd12ece20d3388335560))
- **sources:** accept a Prowlarr address copied from the browser (#104) ([015ff6e](https://github.com/torsher-app/torsher/commit/015ff6e40766cfdb83c13bbbfba0f1faddf437ad))
- **sources:** make Jackett and Prowlarr setups work as documented (#102) ([f8157c1](https://github.com/torsher-app/torsher/commit/f8157c1a29f6e4366c6496d3a82f86713fbec311))
- **follow:** block hashless releases by every listing (#98) ([182e618](https://github.com/torsher-app/torsher/commit/182e6186463e083c2039ed981fc954ca58d38a26))
- **follow:** harden the blocklist, title matching and grab recovery (#96) ([e1d79c0](https://github.com/torsher-app/torsher/commit/e1d79c02949e42b047e3fdf401a1b175015468a4))
- **follow:** keep the season voice when a magnet grab finishes (#91) ([85f3a33](https://github.com/torsher-app/torsher/commit/85f3a3350c3183c4360b6915fccfa77ba05ccd15))
- **tv:** center the gauge icon on the digits (#89) ([81442cd](https://github.com/torsher-app/torsher/commit/81442cd46b116417112b369472eb78d73da77626))
- **web:** align status icons with the cap height of their labels (#85) ([fb5eda9](https://github.com/torsher-app/torsher/commit/fb5eda90795ced63b6799eed719aa458c748bced))
- **web:** delay and hold panel skeletons instead of flashing them (#81) ([3bf1238](https://github.com/torsher-app/torsher/commit/3bf1238553180dfd1cbaabae687defef92b1ad8a))
- **tv:** delay and hold skeletons like the other loaders (#79) ([9332e5a](https://github.com/torsher-app/torsher/commit/9332e5af3a63e13235ba1aac982ea3d8fa9ec564))
- **auth:** harden profile access, sign-in limits and cross-site writes (#76) ([e2b9be9](https://github.com/torsher-app/torsher/commit/e2b9be9ccefae483d5bd0c05bfab2b79d19fbdfb))
- **tv:** soften the shade under row paging arrows (#75) ([47df047](https://github.com/torsher-app/torsher/commit/47df047ca937638622833929c42f8a55025c1ca4))
- **server:** harden parsing of untrusted input (#71) ([823c68e](https://github.com/torsher-app/torsher/commit/823c68e945e9d80211299f5815ae374b09aaa717))
- **server:** count a title as watched past 90% of its duration (#72) ([92d8bbb](https://github.com/torsher-app/torsher/commit/92d8bbb89400fc24632af9d19a1eab55550829dc))
- **server:** guard outbound redirects, local targets and body size (#70) ([76667db](https://github.com/torsher-app/torsher/commit/76667dbb635a54ce3467269c023b0a2050ab5242))
- **web:** return to the requested panel page after sign-in (#69) ([06d8818](https://github.com/torsher-app/torsher/commit/06d881841480fd924431c0fbdf8f7472f54f778d))
- **web:** keep the login form out of the panel shell after sign-in (#67) ([bea984e](https://github.com/torsher-app/torsher/commit/bea984ece2a77c66a9305b922a906b6b81c94bc7))
- **tv:** cut long rail labels with an ellipsis and show them on focus (#65) ([5e747d7](https://github.com/torsher-app/torsher/commit/5e747d7ab728dcf68b88e63b6a3d8746a102b80f))
- **tv:** center rail icons on the focus circle (#59) ([731d0e5](https://github.com/torsher-app/torsher/commit/731d0e508a96895b30433e0c61c64215068832c4))
- **tv:** open title actions on a long press under the pointer (#50) ([4c38bd1](https://github.com/torsher-app/torsher/commit/4c38bd1596f2bbed0d78384c22938cecd33551c7))
- **tv:** keep focus ring clear of clipping windows (#48) ([ff7e03e](https://github.com/torsher-app/torsher/commit/ff7e03e80ddc7bc9581f8b2377134ec41b604b6f))
- **tv:** keep the webOS system screensaver off while the showcase screensaver runs (#47) ([3a6394c](https://github.com/torsher-app/torsher/commit/3a6394c8fb0775cb2b58795cb351e361d4bb49ac))
- **tv:** stretch button contents on older chromium and label frame class (#46) ([03ba6b3](https://github.com/torsher-app/torsher/commit/03ba6b35dc3e51ac5dea62e6a69ab275ccd388d7))
- **tv:** resolve panel address from the showcase base (#42) ([c6ddf44](https://github.com/torsher-app/torsher/commit/c6ddf440e3e8a5ac51aea4fb527775adc2e44174))
- **tv:** send Back from rail sections home and exit from home (#39) ([450049b](https://github.com/torsher-app/torsher/commit/450049bc8b9e32702ed3fecde652dd87bcc9b2c0))
- **logs:** drop noise from the server journal (#32) ([d3e03cf](https://github.com/torsher-app/torsher/commit/d3e03cfa161f158656b36510f32ecf291688120b))
- pointer cursor, visible hover and single highlight in web and tv (#31) ([fa54647](https://github.com/torsher-app/torsher/commit/fa54647f9d7fa78a34b0a7b6fa8cfd9b8eba102f))
- **engine:** keep finished files intact and harden the stream lifecycle (#26) ([92194dc](https://github.com/torsher-app/torsher/commit/92194dc06d0c1da7d686bd964ae8e72d3a33edc6))
- **server:** search indexers without torznab category filter (#20) ([292c3b8](https://github.com/torsher-app/torsher/commit/292c3b84f35ae0a1f9896113e526ffb6c0941ddc))

### Other

- **sources:** trim the indexer troubleshooting list (#105) ([b58f82d](https://github.com/torsher-app/torsher/commit/b58f82ddd835427fa4cd9f47570e756eecc8bc78))
- **release:** publish the image, LG app and compose file from one release workflow (#101) ([f8be293](https://github.com/torsher-app/torsher/commit/f8be2932e4ff731d5c31bda94141ce21a1982f6d))
- **server:** stub dns in the proxy host check test (#23) ([382f709](https://github.com/torsher-app/torsher/commit/382f709f79b4faa37f286b04181121627ade3785))
- **server:** install the torrent engine on first dev start (#10) ([24cad43](https://github.com/torsher-app/torsher/commit/24cad43f55dc6e65b9b573a0a18ffbee30be1f9d))
- **tv:** fail the build on APIs newer than Chromium 68 (#3) ([f6ad416](https://github.com/torsher-app/torsher/commit/f6ad41684070c254a373807cb8fd1d744f08aea5))
- **api-client:** replace ky with native fetch (#2) ([fbebb9d](https://github.com/torsher-app/torsher/commit/fbebb9dccc791112eda05a2c85638074234fddb0))
- **api-client:** extract generated client into shared package ([66c51ab](https://github.com/torsher-app/torsher/commit/66c51abdc3fed9c8f5677f5599bde4aec78382fb))
- init monorepo ([a6992b3](https://github.com/torsher-app/torsher/commit/a6992b32d91fb1db48e0d3a41466809cf702e0d0))

All notable changes to this project will be documented in this file.

