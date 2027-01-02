# Featured Signature previews

These are optimized previews of real Cosmic Signature artworks. The landing page
bundles them so its first artwork appears without waiting for the collection API
or a remote media server. Token identifiers and seeds were verified against the
public API on 2026-09-05. Each response's `TokenInfo.TokenId` and `TokenInfo.Seed`
exactly matched the corresponding record in
`components/landing-v2/featured-art.ts`.

| Preview             | Token metadata                                                             | Original PNG                                                                                                                                     | Original bytes | Preview bytes |
| ------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------: | ------------: |
| `signature-23.webp` | [Signature #23](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/23) | [Original #23](https://a1.cosmicsignature.com/images/new/cosmicsignature/0x17d61f1c00e5d16c399a8e341e9feaea32b275e5426a4375394e74cc855affcc.png) |      3,886,388 |        24,782 |
| `signature-24.webp` | [Signature #24](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/24) | [Original #24](https://a1.cosmicsignature.com/images/new/cosmicsignature/0x5084a87375896c7103ba17b57264f20de35d9e6eb545314680ad5e074dfc33ad.png) |      5,509,752 |        29,736 |

Both originals measure 3456 × 2234 pixels. Both previews measure 960 × 621
pixels, preserve the full artwork and its aspect ratio, and use WebP quality 85.
Only resizing and encoding were applied; no artwork was generated, recolored,
retouched, or cropped.

To reproduce with the repository's `sharp` dependency, download each original
to a temporary file, then run the equivalent of:

```js
await sharp(originalPath)
  .resize({ width: 960, withoutEnlargement: true })
  .webp({ quality: 85 })
  .toFile(outputPath);
```

SHA-256 checksums of the downloaded originals:

```text
23: 4885d70d65e48f29b1eebab2494c4f6da950453babdac1ccc55c9a5f05778953
24: d24d31f9cf188d8fd23601c63a9c9f9dab0a803572888d12fea236e2968757e5
```

SHA-256 checksums of these previews:

```text
23: 8c01836730f569568ae1a771465fe269a076322e94586ead7dce324505dabf76
24: b444f532ef43599924737ed2fd29d7a43393a5db84c926e16a4fcb5568e083d9
```

## Recipient exhibition

The hero pairs each Signature with its original recipient. Its five featured
pieces use the previews of #24 and #23 above, #2 from the reading pages, and
#57 and #67 below. The Hall of Fame matches its plates against the wallet's
actual imprint IDs, so later transfers leave the attribution intact.

On 2027-01-01 the token API confirmed the IDs, seeds and cycles below. The
640px files are the published `thumb_card.webp` renditions from the two
media servers. The 1280px files are the corresponding Light renditions
from Cosmic-Signature-Art, checked against `src/lib/art/still-ladder.json`.
High-density screens can also use the 1920px Light editions of #23 and
#24. Their master checksums match the two originals above. Every file is
the full work at its published aspect ratio.

| Token                                                            | Cycle | Dimensions  |   Bytes | SHA-256 of preview                                                 |
| ---------------------------------------------------------------- | ----: | ----------- | ------: | ------------------------------------------------------------------ |
| [#23](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/23) |     0 | 1920 × 1242 |  96,996 | `3aac2e15094d87f5ed30f27070a4d3aad58d1a102d1def70c726d453e303cf71` |
| [#24](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/24) |     1 | 1920 × 1242 | 118,194 | `4c3208fef6513360cbd77ff485e4f1f8197df7bb6a54363c90fbd6b0bed5f533` |
| [#50](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/50) |     2 | 640 × 414   |  16,744 | `49c66ea6ddc1378cba073506d7f28b13b5b0fd7dc7b33a33310276382066939d` |
| [#52](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/52) |     2 | 1280 × 828  |  66,940 | `93163faa753f5ed916ac889809dee7457dd67ef020b11fc2c11c9b4321c888a9` |
| [#57](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/57) |     2 | 1280 × 828  | 100,476 | `fa7646ede2a58bd7cfc80251fd62797da8f66755a608a245b9629dc0e672c0df` |
| [#67](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/67) |     2 | 1280 × 828  |  70,126 | `00fa20354e364e1484fc3fe0dff630ea0d9597ac28ba88ffe2ea37b02039bc5d` |
| [#73](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/73) |     3 | 640 × 414   |  17,438 | `bab2c7cc758f991620af3ddb68e778c4708429247664fa4ea458488ca7527db0` |
| [#95](https://a1.cosmicsignature.com/api/cosmicgame/cst/info/95) |     3 | 640 × 414   |  10,350 | `d61b1a35e785ad38189250b5ba0d5d73b04f93052cb7b23f4c2efe143de19fc8` |

## Three views of one recording

The opening film follows Signature #23. The first photograph in the exhibition is
its Syzygy view. The other four featured works use different published camera
angles so the series shows the range of Gravity. Each view uses that work’s seed.
The stills, the Light animation, the NFT record and the original allocation all
follow the same token.

| Signature                                         | Gravity photograph | Recorded step | Recorded outcome                |
| ------------------------------------------------- | ------------------ | ------------: | ------------------------------- |
| [#23](https://a1.cosmicsignature.com/metadata/23) | Syzygy             |       713,360 | Together through step 8,000,000 |
| [#57](https://a1.cosmicsignature.com/metadata/57) | Slingshot          |       203,183 | Escape at step 1,760,000        |
| [#24](https://a1.cosmicsignature.com/metadata/24) | Eclipse            |       797,705 | Escape at step 1,530,000        |
| [#2](https://a1.cosmicsignature.com/metadata/2)   | Inscription        |       805,149 | Together through step 8,000,000 |
| [#67](https://a1.cosmicsignature.com/metadata/67) | Horizon            |       435,798 | Escape at step 1,320,000        |

The photograph records the step identified by `gravity.views[].step` for the
named camera in the asset manifest. The animation shows one million steps.
The longer observation comes from
`properties.simulation.fate` in the linked metadata. An escape uses
`ejection_step`. When no escape was observed, `horizon_steps` marks the end
of the observation. Check both `properties.token_id` and `properties.seed`
before associating an observation with a work.

These are original WebP files from the CC0 collection. On 2027-01-02 the
files matched the byte lengths, dimensions and SHA-256 values published by
both media servers. To verify a file, take the prefixed seed from the NFT
record and open `https://a1.cosmicsignature.com/images/new/cosmicsignature/{seed}/metadata/assets.json`
or its counterpart on `a2.cosmicsignature.com`. Look up the listed source
under `images/web/` in the same seed directory. The overview uses the smaller
files. Only the opening work also bundles the large Gravity and Ink versions.

| File                             | Source                          | Dimensions  |   Bytes | SHA-256                                                            |
| -------------------------------- | ------------------------------- | ----------- | ------: | ------------------------------------------------------------------ |
| `signature-23-gravity.webp`      | `gravity_syzygy_card.webp`      | 864 × 559   | 103,310 | `6115e60603564f0e3a500ceae2128363763f580408620975ead2f9769dc6f767` |
| `signature-23-ink.webp`          | `ember_preview.webp`            | 640 × 414   |  16,214 | `10a50c137fd62da4a2580f41c6110e6d2801bd47f1c50322bb4d3ea65b844344` |
| `signature-23-gravity-1728.webp` | `gravity_syzygy_preview.webp`   | 1728 × 1117 | 467,920 | `a9be6589fdefee791cc5f6bb7f1d645ac08c547ceb04c470aa116d9220bf4851` |
| `signature-23-ink-3456.webp`     | `ember_full.webp`               | 3456 × 2234 | 325,624 | `9bcbf71b151094f9eada42409fe1e98a6de02247bc2c8d2a3c9b06e12105352a` |
| `signature-57-gravity.webp`      | `gravity_slingshot_card.webp`   | 864 × 559   |  95,480 | `b02c7e8cc66f7139c6f431d712169374d59e5c80044a5a62576d3053471c334a` |
| `signature-57-ink.webp`          | `ember_preview.webp`            | 640 × 414   |  22,122 | `58379ce0a6a7afa274602713ccb340db209829f74836681df946e6ce8af57ea2` |
| `signature-24-gravity.webp`      | `gravity_eclipse_card.webp`     | 864 × 559   |  86,850 | `cf9e880e55958831420730224518cc1cbdc2ad23d1aabd97a168b7697f7d8ebb` |
| `signature-24-ink.webp`          | `ember_preview.webp`            | 640 × 414   |  15,698 | `933ead7c757279b7e289090a618599a33af584d727dbfbd07aa0a914ca286e0e` |
| `signature-2-gravity.webp`       | `gravity_inscription_card.webp` | 864 × 559   | 102,092 | `7c4f2c09d215aa9b937822a09596a46460f6ac217afc887629b0a566ac99a44a` |
| `signature-2-ink.webp`           | `ember_preview.webp`            | 640 × 414   |  24,150 | `66e921717c79d784505542c2177d58db37a636d79dc591b9756d403e828e36c1` |
| `signature-67-gravity.webp`      | `gravity_horizon_card.webp`     | 864 × 559   |  78,952 | `f31e99b8052b65d2d0552989cfe7eb0ad2b8185c8f8d84dcd6300fb21c8c8781` |
| `signature-67-ink.webp`          | `ember_preview.webp`            | 640 × 414   |  20,612 | `a4e5da97f8a0ffa7f832c920d06da1841e4c0a4d1d7aae802e91d74214042974` |

## Opening film

The silent film opens above a cloud deck at dawn. A moving camera projects an
original painted sky and cloudscape onto a curved atmosphere and cloud layers.
The sunrise matches the position of a body in the next shot. The camera then
passes between the three trajectories of Signature #23 and pulls back to show
their shape. The two matte paintings were created with ImageGen. The camera,
geometry, lighting, timing and color treatment were authored for this film.

The three paths use samples 0 through 1800 at a stride of 3 from
`experiments/orbital-music/data/motion-23.json` in CS-Image-Generation. The
recording replays the published seed
`0x17d61f1c00e5d16c399a8e341e9feaea32b275e5426a4375394e74cc855affcc`.
The strands, moving lights and cloud environment interpret the recording for
the film. The collection below it displays the published artwork.

Both cuts run for 300 frames at 24 fps. The orbit and reveal begin at 4.5 and
8.5 seconds. Each orientation has its own camera framing and opening WebP.
The on-screen titles and playback controls are localized in the landing
message catalogs.
