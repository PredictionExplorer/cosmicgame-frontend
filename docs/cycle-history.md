# Cycle history and My results

## Entry points

| Route                                               | What opens                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/allocation`                                       | Synchronized portraits, recipient comparison, turning points and finalized cycle records         |
| `/allocation/1`                                     | Cycle 1 by role or wallet, its timeline, Signatures, ETH split and detailed records              |
| `/allocation/1?view=replay#timeline`                | Playback from the opening gesture, paused for reduced motion                                     |
| `/allocation/1?moment=chrono#timeline`              | The gesture behind the Chrono-Warrior record                                                     |
| `/allocation/1?gesture=<eventLogId>#timeline`       | An individual event, including gestures that share a timestamp                                   |
| `/allocation?address=<address>&cycle=1#participant` | A wallet’s allocations, activity and Signatures. Omit the cycle for the full collection.         |
| `/my-results?cycle=1`                               | Connected wallet results or a public address lookup. Omit the cycle for the latest finalization. |

An explicit public lookup uses `address` on My results and `wallet` on cycle records. The replay reserves `address` for focusing a lane in the gesture plot. Keep automatic account selection out of navigation URLs. Public lookups are shareable and appear in browser history.

## Reconciliation

- The archive reads at most four gesture histories together. The shared historical query checks the compact response against the finalized count, event identities, order, role holders and durations. An older deployment can supply the full gesture list instead. An unverifiable sequence leaves the confirmed allocations available and offers a replay retry.
- A hold ends at the next gesture or finalization. A tie preserves the incumbent. The replay distinguishes the gesture, the start of the Endurance Champion interval and the first second its duration exceeded the previous Chrono-Warrior record. Only the gesture is an on-chain event.
- The public ledger replaces the collective anchor entry with individual shares when they reconcile with the deposit. A failed check leaves the aggregate in place and marks the recipient count as partial. Retrieval entries never increase the original allocation.
- My results uses paginated v2 records. The wallet reader combines final allocations and Anchor Distributions in integer base units, then reconciles secondary ETH deposits and attached assets. A missing required ledger produces a retry. An incomplete retrieval read preserves the original allocation and leaves the status unknown.
- Participation CST comes from the full gesture history of the selected cycle. It is credited during the cycle and excluded from finalization totals. Attached assets are listed separately in their own units.
- ETH ready to retrieve and ETH held in anchors follow different action paths. Only the matching connected wallet sees the account actions. Existing retrieval and anchor flows handle transactions and invalidate the results query. The indexer can lag a confirmation, so the page also supports a manual refresh.

## Regression checks

Run `npm test -- --runInBand cycle-history WalletResultsPage useWalletResults services/api/__tests__/results.test.ts` and `npm run test:e2e -- e2e/my-results.spec.ts`. Browser fixtures cover public lookups, connected accounts, anchor-only recipients, unavailable data, cycle navigation and exact gesture links without submitting a transaction.
