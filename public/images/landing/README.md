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

## Film before the art section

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
