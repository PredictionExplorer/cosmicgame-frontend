import { v4CycleIssuanceNote } from '@/content/chaos-zero/text.en';
import { ethDistributionFacts, nftAllocationFacts, protocolFacts } from '@/content/protocol-facts';

import type { LandingText } from './structure';

/** English landing copy, keyed by the skeleton in structure.ts. */
export const landingTextEn = {
  meta: {
    title: 'Cosmic Signature: Procedural On-Chain Art Protocol on Arbitrum',
    description:
      'Cosmic Signature creates generative art on Arbitrum. See how ETH, CST and NFTs are allocated across its tracks and meet the recipients in the Hall of Fame.',
    keywords: [
      'Cosmic Signature',
      'procedural art protocol',
      'on-chain art',
      'Arbitrum',
      'three-body problem',
      'generative art',
      'Public Goods',
      'Protocol Guild',
      'CC0',
    ],
  },

  hero: {
    eyebrow: 'Generative art · Arbitrum',
    headlineLead: 'One orbit.',
    headlineAccent: 'Three views.',
    subhead:
      'Each Cosmic Signature NFT starts with a seed on Arbitrum. Switch views to follow the same three bodies in motion.',
    artCtaLabel: 'How it’s made',
    art: {
      viewAriaLabel: 'View Cosmic Signature {tokenLabel} in the app',
      artworkAlt: 'Cosmic Signature {tokenLabel} — deterministic three-body generative artwork',
      galleryCta: 'Browse the full gallery',
    },
  },

  hall: {
    introduction:
      'Each ETH or CST gesture adds time to a shared clock and makes you the Last Signer. At zero, the Last Signer can finalize the cycle first and receive ETH, CST and unique art NFTs.',
    cycleLink: 'How a cycle works',
    heading: 'Hall of Fame',
    description:
      'You can become Endurance Champion with a single gesture if it keeps you in the lead the longest. Hold that title for the longest uninterrupted stretch to become Chrono-Warrior.',
    note: 'Totals show direct allocations before gesture costs and fees. They exclude Participation CST and Anchor Distributions. Participation does not guarantee an allocation.',
  },

  cycle: {
    eyebrow: 'The Cycle',
    heading: 'How long could you hold the lead?',
    steps: {
      gesture: {
        title: 'Make a gesture',
        body: 'Leave your mark with ETH or CST. Each gesture makes you the Last Signer and records a Stellar Selection entry on-chain.',
      },
      extend: {
        title: 'Extend the clock',
        body: 'Every gesture adds time to the Cycle Finalization Time, so the cycle runs for as long as people keep taking part.',
      },
      finalize: {
        title: 'Finalize and allocate',
        body: 'When the clock reaches zero, the Last Signer can finalize first. Finalization imprints new Signatures and distributes the Cycle Reserve across the tracks below.',
      },
    },
    gestureCtaLabel: 'Make a gesture',
    guideCtaLabel: 'How it works, step by step',
  },

  art: {
    eyebrow: 'The Art',
    heading: 'A million steps in 30 seconds.',
    description:
      'Every Cosmic Signature NFT visualizes three celestial bodies orbiting under Newtonian gravity. Its seed is recorded on-chain; an open-source renderer creates the image off-chain. Reproduction uses that seed, the matching renderer revision and configuration, and a compatible toolchain.',
    playbackHint:
      'Play the Light animation of your chosen Signature. Pause anywhere to see how three paths build up the image.',
    showcase: {
      viewAriaLabel: 'View Cosmic Signature {tokenLabel}',
      artworkAlt: 'Cosmic Signature artwork {tokenLabel}',
    },
    stageLabel: 'Stage',
    stages: {
      seed: {
        title: 'Seed',
        body: 'The short code beneath the image is part of a 32-byte seed recorded on Arbitrum. To recreate the work, use the full seed, the original renderer version and settings, and compatible software.',
      },
      simulation: {
        title: 'Simulation',
        body: 'Watch one body turn as the other two pull on it. The renderer tests 100,000 starting arrangements, calculating a million steps for each with a fourth-order Yoshida integrator.',
      },
      selection: {
        title: 'Selection',
        body: 'Which orbit becomes the artwork? The renderer ranks each one by several measures of motion, combines the rankings with the Borda method and checks how the finalists look as images.',
      },
      camera: {
        title: 'Camera',
        body: 'Look where two trails cross. As the camera moves slowly along an ellipse, the nearer trail shifts against the one behind it. That shift gives the image depth.',
      },
      color: {
        title: 'Color',
        body: 'Compare the colors of the three trails. The renderer varies hue, lightness and chroma in a continuous OKLCh palette, so the colors can sit close together or far apart.',
      },
      'spectral-render': {
        title: 'Spectral render',
        body: 'Follow a fine line into a broad ribbon. Its width changes with the body’s speed. Sixty-four wavelength bins span 380 to 700 nanometers. Depth of field brings some paths into sharper focus than others.',
      },
      signature: {
        title: 'Signature',
        body: 'Look for the soft glow around a bright trail. The renderer balances light and shadow, adds that glow and adjusts the colors to finish the work. The same motion underlies the still and the animation.',
      },
    },
    facts: {
      imprinted: { label: 'Imprinted so far' },
      resolution: { label: 'Native resolution' },
      animation: { label: 'Animation', value: '30 s at 60 fps' },
      license: { label: 'License' },
    },
  },

  tracks: {
    eyebrow: 'Allocation Tracks',
    heading: 'Every Cycle Reserve, allocated by rule.',
    description: `At finalization, configured ETH shares are distributed and fixed CST allocations and NFTs are created. About half the ETH reserve carries forward, with rounding and omitted-track exceptions; reserve growth is not guaranteed.${v4CycleIssuanceNote}`,
    ethLabel: 'ETH from each Cycle Reserve',
    fixedLabel: 'CST and NFTs, every cycle',
    fixedEach: `Each recipient receives ${protocolFacts.specialAllocationCst.toLocaleString('en-US')} CST and one Cosmic Signature NFT.`,
    recipients: { one: '{count}\u00a0recipient', other: '{count}\u00a0recipients' },
    items: {
      'signature-allocation': {
        title: 'Signature Allocation',
        body: `Whoever finalizes receives this allocation. Only the Last Signer can finalize for the first ${protocolFacts.finalGestureExclusivityHours} hours after the deadline. Includes ${protocolFacts.specialAllocationCst.toLocaleString('en-US')} CST in total and ${nftAllocationFacts.mainPrizeNftPhrase.en}.`,
      },
      'compounding-reserve': {
        percent: '~50%',
        title: 'Compounding Cycle Reserve',
        body: 'Carries into the next Performance Cycle. The retained amount can vary; growth is not guaranteed.',
      },
      'chrono-warrior': {
        title: 'Chrono-Warrior Allocation',
        body: `To the participant who held the Endurance Champion position for the longest consecutive interval. Includes ${protocolFacts.specialAllocationCst.toLocaleString('en-US')} CST and one Cosmic Signature NFT.`,
      },
      'public-goods': {
        title: 'Public Goods Allocation',
        body: 'Sent to the Public Goods Vault; anyone can separately forward its balance to the current beneficiary, Protocol Guild.',
      },
      'anchor-distribution': {
        title: 'Anchor Distribution',
        body: 'Distributed proportionally across all Cosmic Signature NFTs anchored to the protocol for this cycle.',
      },
      'eth-stellar-selection': {
        title: 'ETH Stellar Selection',
        body: `Shared across ${protocolFacts.ethStellarSelectionRecipients} selections. Weights use each gesture’s undiscounted, premium-free ETH base cost; repeats are possible.`,
      },
      'participant-nft-stellar-selection': {
        title: 'NFT Stellar Selection — Participants',
        body: 'Uses the same ETH base-cost weights as participant ETH selection. CST gestures use the concurrent ETH base cost; repeats are possible.',
      },
      'anchored-nft-stellar-selection': {
        title: 'Anchored-NFT Stellar Selection',
        body: 'Selected at random from Random Walk NFT anchor-holders.',
      },
      'endurance-champion': {
        title: 'Endurance Champion Allocation',
        body: 'The participant who held the Last Signer position longest on a single gesture.',
      },
      'final-cst-gesture': {
        title: 'Last CST Signer Allocation',
        body: 'The participant who made the most recent CST gesture in the cycle. Only a CST gesture changes this role.',
      },
    },
  },

  anchoring: {
    eyebrow: 'Anchoring',
    heading: 'Anchor Cosmic Signature NFTs to the protocol.',
    body: `Anchor a Cosmic Signature NFT and it receives a proportional share of the ${ethDistributionFacts.anchorDistributionPercentage}% Anchor Distribution every cycle, paid out when the anchor is released. You can release it at any time, but each NFT can be anchored only once.`,
    bullets: [
      'ETH accrues every cycle and is retrieved at release',
      'No fixed term and no penalty; releasing is permanent for that NFT',
      'Random Walk NFTs, from the companion collection, can be anchored too',
      `Anchored Random Walk NFTs enter the Anchored-NFT Stellar Selection: ${protocolFacts.specialAllocationCst.toLocaleString('en-US')} CST and a Cosmic Signature NFT, no ETH`,
    ],
    ctaLabel: 'Anchor in the app',
  },

  publicGoods: {
    eyebrow: 'Public Goods',
    heading: 'Every cycle funds Ethereum’s core contributors.',
    body: 'Each finalized cycle allocates a configured ETH share to the Public Goods Vault. A separate permissionless transaction forwards its balance to the current beneficiary, Protocol Guild. The vault owner can change that beneficiary.',
    disclaimerHeading: 'Disclaimer',
    // lexicon-allow-start: explicit legal denial of charitable-tax-treatment framing.
    disclaimer:
      'This is a forwarding of ETH to a public-goods address (currently Protocol Guild). It is not a charitable contribution in the U.S. tax sense, and Cosmic Signature makes no representation about its tax treatment.',
    // lexicon-allow-end
    card: {
      label: 'Cycle allocation',
      description:
        'of the reserve is allocated to the Public Goods Vault at finalization, for separate forwarding.',
      tableRows: {
        contributors: { label: 'Protocol Guild contributors' },
        enforcement: { label: 'Enforcement', value: 'on-chain' },
        recipient: { label: 'Recipient' },
      },
    },
    ctaLabel: 'Learn about Protocol Guild',
  },

  council: {
    eyebrow: 'Cosmic Council',
    heading: 'Protocol Coordination, on-chain.',
    body: 'CST holders coordinate the protocol on-chain: they delegate weight, submit Coordination Proposals and express Support or Opposition.',
    columns: {
      proposal: {
        title: 'Coordination Proposal',
        body: `Any address with at least ${protocolFacts.councilProposalThresholdCst} CST of delegated weight may submit a proposal. ${protocolFacts.councilVotingDelayDays}-day coordination delay, ${protocolFacts.councilVotingPeriodWeeks}-week coordination period.`,
      },
      weight: {
        title: 'Coordination Weight',
        body: 'Each CST expresses one unit of weight once delegated. Expression is a cryptographic signature, not a share or equity instrument.',
      },
      quorum: {
        title: 'Coordination Quorum',
        body: `A proposal passes if Support exceeds Opposition and Support plus Abstain weight reaches ${protocolFacts.councilQuorumPercent}% of total CST supply. Opposition weight does not count toward the quorum.`,
      },
    },
  },

  verifiability: {
    eyebrow: 'Verifiability',
    heading: 'Open, verified, reproducible.',
    body: 'Inspect on-chain seeds, the matching renderer revision, contract addresses, and the published verification and audit status.',
    pillars: {
      cc0: {
        title: 'CC0 1.0',
        body: 'Project-owned materials in the Cosmic Signature repositories: contracts, shaders and rendering pipelines. No rights reserved; third-party dependencies, fonts and assets keep their own licenses.',
      },
      verification: {
        title: 'Verification status',
        body: 'The app links public contract addresses, source-code resources, verification context, and audit/report status so anyone can inspect what has been published.',
      },
      reproducible: {
        title: 'Reproducible art',
        body: 'The renderer provides manual reference-image checks. Reproduction uses the same seed, renderer revision, configuration and compatible toolchain.',
      },
    },
    evidenceLabel: 'Check it yourself',
  },

  faq: {
    eyebrow: 'Clarifications',
    heading: 'Questions worth answering plainly.',
    moreLabel: 'More answers in the FAQ',
    items: [
      {
        question: 'What do I actually do as a participant?',
        answer:
          'Every gesture you make with ETH or CST makes you the Last Signer and records a weighted Stellar Selection entry. A later gesture can credit you with Participation CST. You may anchor eligible NFTs or use delegated CST weight in the Cosmic Council. Participation does not guarantee an allocation.',
      },
      {
        question: 'What is the art, technically?',
        answer:
          'Each Signature visualizes a three-body simulation from a seed recorded on-chain. The open-source renderer selects orbital candidates and produces images off-chain. Reproduction requires the matching renderer revision and configuration as well as the seed.',
      },
      {
        question: 'When does the next cycle open?',
        answer: `The next cycle currently opens ${protocolFacts.currentNextCycleDelayDays} days after the previous cycle finalizes. The contract owner can adjust this delay. While you wait, you can retrieve earlier allocations. Once the cycle opens, anyone can make the first ETH gesture, which starts the new countdown.`,
      },
      {
        question: 'Where do the ETH allocations come from?',
        answer:
          'From the Cycle Reserve, which grows as participants make gestures. When a cycle finalizes, about half rolls forward into the next cycle’s Compounding Reserve; the remainder is distributed across allocation tracks (Signature Allocation, Chrono-Warrior, Anchor Distribution, Stellar Selection, Public Goods) per on-chain parameters.',
      },
      // lexicon-allow-start: explicit denial of charitable-tax-treatment framing.
      {
        question: 'What exactly is Public Goods?',
        answer: `${ethDistributionFacts.publicGoodsPercentage}% of the reserve is allocated to a Public Goods Vault. Anyone can separately forward its balance to the configured beneficiary, currently Protocol Guild; the owner can change that beneficiary. A failed transfer from the protocol can leave the share in the reserve.`,
      },
      // lexicon-allow-end
      // lexicon-allow-start: explicit denial of lottery, casino, gambling, house, dealer, and bet categories.
      {
        question: 'Is this a lottery, casino, or gambling product?',
        answer:
          'No. Cosmic Signature is a procedural on-chain art protocol. Participants make gestures during a Performance Cycle; the protocol distributes allocations across its allocation tracks when the cycle finalizes. There is no house, no dealer, no bet. Allocations recognize endurance, timing, and participation. The one random allocation track, Stellar Selection, is a protocol-level procedural distribution.',
      },
      // lexicon-allow-end
      // lexicon-allow-start: explicit investment and securities denial.
      {
        question: 'Is any of this an investment?',
        answer:
          'No. CST tokens express participation and coordination weight within the protocol, not equity, profit share, dividend, or investment contract. No team wallet receives ETH from participant gestures. Cosmic Signature makes no representation about token price or future behavior and does not solicit participation as an investment.',
      },
      // lexicon-allow-end
      {
        question: 'Why does the Participation CST amount change?',
        answer: `The amount grows linearly with elapsed time, at about ${protocolFacts.v3.dynamicCstRewardPerMinuteAtLaunch} CST per minute at the original increment. Each gesture after the first credits the person who was the Last Signer just before it. Finalization creates no additional Participation CST.`,
      },
      {
        question: 'How do ETH and CST gestures affect the CST Calibration Window?',
        answer:
          'V3 changes the CST decline rate. ETH gestures can increase it subject to a minimum-window safeguard; CST gestures reduce it and restart the ceiling using twice the premium-free base cost and on-chain minimums. Duration is derived from the ceiling and rate, rather than adjusted by a fixed percentage.',
      },
      {
        question: 'Can I fork this?',
        answer:
          'Yes. Project-owned contracts, shaders, renderers, marketing pages, and documentation are dedicated under CC0 1.0 — no rights reserved. Third-party dependencies, fonts, and assets remain under their own licenses; see THIRD_PARTY_NOTICES.md.',
      },
    ],
  },
  closing: {
    eyebrow: 'The collection',
    heading: 'Every cycle adds to the collection.',
    body: 'Follow the live cycle, make a gesture, or browse every Signature imprinted so far.',
  },
} satisfies LandingText;
