# Arbitrum One NFT discovery

The picker reads Cosmic Signature and Random Walk from the active deployment's
dashboard addresses. On Arbitrum One it adds [ten other collections](../config/walletNftCollections.ts).
It reads holdings directly from the contracts. Other ERC-721s can be entered by OpenSea
link or by address and token ID.

Cosmic Signature uses the gallery's seed index and published render files. Random Walk
uses the numbered thumbnails. Attaching either token transfers it to the Allocations
Wallet when the gesture succeeds. The separate ETH cost reduction only marks a Random
Walk as used for that purpose. Wallet-held NFTs remain attachable after that use.

## Selection

We reviewed collections from [OpenSea](https://opensea.io/discover/chain/arbitrum),
[CoinGecko](https://www.coingecko.com/en/nft/chains/arbitrum-one) and Arbiscan.
The table ranks the selected collections by unique holder addresses on Arbiscan on
2026-12-31. Holder count estimates how many wallets the picker can serve. Custody
contracts and users with multiple wallets affect that estimate. The ranking covers
only the ten collections in the registry.

Each collection had at least one transfer between nonzero addresses within Arbitrum One
blocks 518,479,669–538,480,077. The example transfers are independent of the sampled IDs.

| Collection on Arbiscan                                                                       | Holders | Sample ID | Activity                                                                                              |
| -------------------------------------------------------------------------------------------- | ------: | --------: | ----------------------------------------------------------------------------------------------------- |
| [Arbitrum Odyssey NFT](https://arbiscan.io/token/0xfae39ec09730ca0f14262a636d2d7c5539353752) | 566,945 |         6 | [Transfer](https://arbiscan.io/tx/0x05fe76633f03b7a1af03f29e12b607cb7912f18bb4daa853b40a66999e13bbb1) |
| [Government Toucans](https://arbiscan.io/token/0x642ffab2752df3bce97083709f36080fb1482c80)   |  14,797 |     45123 | [Transfer](https://arbiscan.io/tx/0xc39956a0e6f16ec479e6a28413f07e0dac753b1d1693be57753889db59b9d15f) |
| [ArbiDudes](https://arbiscan.io/token/0x1ac7a2fc7f66fa4edf2713a88cd4bad24220c86c)            |   4,574 |         6 | [Transfer](https://arbiscan.io/tx/0xfabf3b1303c82e69a5aca506a9fcbe7dc9bc2a9e306d46b21bca1f0e7aa20913) |
| [Zeeverse: ZEE](https://arbiscan.io/token/0x094fa8ae08426ab180e71e60fa253b079e13b9fe)        |   4,198 |         5 | [Transfer](https://arbiscan.io/tx/0x8b59305e40f8c170b170d56d6a3a3fd822746aac3b2cd3e86fd510a4da9b36e0) |
| [GMX Blueberry Club](https://arbiscan.io/token/0x17f4baa9d35ee54ffbcb2608e20786473c7aa49f)   |   3,599 |         6 | [Transfer](https://arbiscan.io/tx/0x33216eeb55ab20b938aa98abb64c787c49f03e474b8c28b93f8bfd82d7c1ebe1) |
| [ArbiPunks](https://arbiscan.io/token/0x4772fb92e6606c87f7cddccdb880f7677768815c)            |   2,215 |         5 | [Transfer](https://arbiscan.io/tx/0xd42bb574fdfc4efb1d639e8b9543cd1cf0336c16744c7801c7563e291038d4ff) |
| [The Knowers](https://arbiscan.io/token/0x986094d0b882005f9f58081b20c310772bf3688d)          |   1,079 |         6 | [Transfer](https://arbiscan.io/tx/0x2c846e1fa7d1016dcd6d0c009dafe4cae32337b896b0680546b4f83576988173) |
| [Arbitrum Genesis NFT](https://arbiscan.io/token/0xea521f642d1ee05aca25979b7b6d7c83b24aa901) |     906 |         5 | [Transfer](https://arbiscan.io/tx/0x36b4ed38ba0d84bb8c08af3f1c4bcc5c98fd0d55ab43c573bbf75310f2c0158f) |
| [Realm](https://arbiscan.io/token/0x4de95c1e202102e22e801590c51d7b979f167fbb)                |     808 |      3241 | [Transfer](https://arbiscan.io/tx/0x0ef8fa197ea094d96eb8419b77ffc5a82a70f65505695d7bc43ffd1687b22659) |
| [Arbibots](https://arbiscan.io/token/0xc1fcf330b4b4c773fa7e6835f681e8f798e9ebff)             |     468 |         4 | [Transfer](https://arbiscan.io/tx/0xd9dc8db0c3ae0fcc609612f29fb2a9e93b5ca75fe43e93f129527a973ec5380d) |

## Rechecking a contract

1. Confirm its Arbitrum One address from the project or collection listing. Exclude
   financial positions, restricted transfers and obsolete contracts. The two project
   contracts come from the dashboard and must stay out of the static registry.
2. Read `supportsInterface` for [ERC-721](https://eips.ethereum.org/EIPS/eip-721)
   (`0x80ac58cd`) and its optional enumeration extension (`0x780e9d63`).
3. For a public sample owner, check `balanceOf`, read `tokenOfOwnerByIndex(owner, 0)`
   and verify that `ownerOf` returns the same owner. Read `tokenURI` separately.
4. Simulate `approve` and `transferFrom` separately from the owner's address using
   `eth_call`. These checks used the [public Arbitrum RPC](https://docs.arbitrum.io/chain-info)
   and broadcast no transactions. Individual NFTs can still have transfer restrictions.

## Preview availability

Keep the collection name, address and ID independent of the preview. Realm and
Arbibots use inline artwork. GMX Blueberry Club, The Knowers and Arbitrum Genesis use
IPFS, with redundant gateways for both metadata and images. Zeeverse uses HTTPS.

Government Toucans' IPFS metadata was unavailable, ArbiDudes' issuer returned 503 and
ArbiPunks' API hostname no longer resolved. For those three, the picker labels and links
a public OpenSea item preview. The image route redirects the browser to that exact
contract and token ID, without the referring page or wallet address. A preview can
contain just the item's title when the original is missing. If the issuer restores its
metadata, recheck several items and remove the collection's `openSea` setting.

## Arbitrum Odyssey artwork

The collection's original Galxe metadata endpoint now returns HTTP 410. On Arbitrum One
the [server resolver](../components/attachments/odyssey.server.ts) recognizes the exact
retired URI for the requested contract and token. It reads `cid(tokenId)` from that contract
and uses the campaign's artwork. Different campaigns overlap in the token sequence.
For any new campaign, check the ID on chain and compare the original and archived art
on at least two items before adding it. Unknown IDs keep the unavailable-image state.

The following examples link to the item pages used to verify the publisher and archive
image URLs. The server only requests static artwork from the configured public CDNs.
The picker and the attached asset pages share the same cached image sources.

| Campaign | Edition                     | Example token                                                                                   |
| -------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| 4017     | Enter The Odyssey           | [#1](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1)             |
| 4173     | The Blueberry Nebula        | [#600000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/600000)   |
| 207576   | Travel in Packs             | [#439001](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/439001)   |
| 240904   | Pulsar in the Distance      | [#630545](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/630545)   |
| 240905   | Signs of Life               | [#646000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/646000)   |
| 245496   | An Unexpected Friend        | [#914000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/914000)   |
| 245497   | Galaxy of the Predatoooors  | [#912000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/912000)   |
| 245564   | Dark Matter                 | [#1082000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1082000) |
| 245597   | Eternal Tranquility         | [#1080000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1080000) |
| 245598   | A Peculiar Encounter        | [#1214000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1214000) |
| 245631   | Traversing the Lavender Sea | [#1216000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1216000) |
| 261881   | The Treasureverse           | [#1366000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1366000) |
| 262711   | Mechanical Encounter        | [#1360000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1360000) |
| 263548   | Intergalactic Discourse     | [#1482000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1482000) |
| 263549   | Flashing Lights             | [#1498000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1498000) |
| 265264   | The Odyssey                 | [#1612000](https://opensea.io/item/arbitrum/0xfae39ec09730ca0f14262a636d2d7c5539353752/1612000) |
