import { chaosZeroParagraphs } from '@/content/chaos-zero/text.zh';
import { AUDIT_FINDINGS_TOTAL, HACKEN_AUDIT } from '@/content/legal/audit';
import { protocolFacts } from '@/content/protocol-facts';

import type { LearnText } from './structure';

/** 附加在每篇中文文章末尾的共享附录章节。 */
/** 中文“学习”栏目文案，以 structure.ts 中的骨架为键。 */
export const learnTextZh = {
  hub: {
    meta: {
      title: '了解 Cosmic Signature · 链上艺术、演绎周期与 Arbitrum',
      description:
        '了解 Cosmic Signature 的运作原理：演绎周期、落笔、CST、三体 NFT 艺术、Arbitrum 合约、锚定、公共物品与风险释疑。',
    },
    h1: '了解 Cosmic Signature',
    intro:
      '这里汇集了一组简明指南，带你读懂 Cosmic Signature。这套程序化链上艺术协议运行于 Arbitrum；参与者在演绎周期中落笔，共同塑造确定性的三体 NFT 艺术。',
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: '学习',
    },
    groups: {
      start: {
        title: '从这里开始',
        description: '四篇指南，讲清协议是什么、周期如何运转、落笔做什么，以及作品从何而来。',
      },
      mechanics: {
        title: '运作机制',
        description: '协议所在的链、合约、CST 与宇宙议会，以及锚定。',
      },
      context: {
        title: '背景',
        description: '公共物品、收藏与交易作品的去处，以及协议不是什么。',
      },
    },
    whitePaper: {
      eyebrow: '完整参考',
      readLabel: '阅读白皮书',
    },
    quizCta: {
      heading: '自认已经读懂协议了？',
      body: '一百道题，三个层级，全部出自白皮书。每道题都附有规则讲解与原文章节，方便边答边学。',
      linkLabel: '开始知识测验',
    },
  },
  articleUi: {
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: '学习',
    },
    guideTemplate: '第 {number} 篇，共 {total} 篇',
    readingTimeTemplate: '约 {minutes} 分钟读完',
    nextGuideLabel: '下一篇指南',
    contents: {
      railLabel: '本页内容',
      openLabel: '目录',
      backToTopLabel: '回到顶部',
    },
    headingLinkTemplate: '本节链接：{title}',
    relatedResourcesHeading: '相关资源',
    contractsFigure: {
      title: 'Arbitrum One 上的核心合约',
      caption: '每个地址都可在 Arbiscan 上打开。合约页面列出全部官方地址，包括各金库与钱包。',
    },
  },
  articles: {
    'what-is-cosmic-signature': {
      cardTitle: '协议是什么',
      cardDescription: '运行于 Arbitrum 的程序化艺术，由每个演绎周期的落笔共同塑造。',
      title: '什么是 Cosmic Signature？ · Cosmic Signature',
      description:
        'Cosmic Signature 是运行于 Arbitrum 的程序化链上艺术协议；参与者在演绎周期中落笔，共同塑造确定性的三体 NFT 作品。',
      h1: '什么是 Cosmic Signature？',
      summary:
        'Cosmic Signature 是运行于 Arbitrum 的程序化链上艺术协议。参与者在演绎周期中落笔，每一笔都会写入链上记录，共同塑造由链上数据生成的确定性 Cosmic Signature NFT 作品。',
      sections: [
        {
          heading: '简明定义',
          body: [
            'Cosmic Signature 将链上参与、确定性艺术生成与协议分配融为一体。协议运行于 Arbitrum——以太坊 Layer 2 网络，重要操作和记录都可在链上查验。',
            '每个演绎周期都会汇集一系列落笔。周期收官后，最终签名将铭刻为 NFT 作品，周期储备则按协议规则发放至各条分配轨道，其中包括当前转拨给 Protocol Guild 的公共物品分配。',
          ],
        },
        {
          heading: '名称为何重要',
          body: [
            '名称中的 Signature，指每个周期最终生成的作品。每一笔都会改变周期状态，并随最终签名一同写入协议历史。',
          ],
        },
        {
          heading: '协议有何独特之处',
          body: [
            'Cosmic Signature 不只是画廊或智能合约界面。它以演绎周期串联公开链上操作、确定性视觉输出和分配机制。每个周期的最终签名都来自公开的共同参与，而非一次孤立的铭刻操作。',
            '理解协议，可以从当前周期、最终签名、CST、锚定、宇宙议会和公共物品分配这些核心概念入手。所有记录都可回溯至 Arbitrum。',
          ],
        },
        {
          heading: '如何阅读公开数据',
          body: [
            '无需连接钱包，你也能在应用中查看当前周期、统计、获配者、合约地址、画廊记录和资助记录：每个数字都来自 Arbitrum 上的公开记录。',
            '在这里读懂规则，再到应用中查看它在当前周期里如何生效：此刻的落笔价格、剩余时间，以及已经记录下的一切。',
          ],
        },
      ],
    },
    'how-the-performance-cycle-works': {
      cardTitle: '演绎周期',
      cardDescription: '一个周期如何开启、依倒计时推进、完成收官并分配周期储备。',
      title: 'Cosmic Signature 演绎周期如何运作 · Cosmic Signature',
      description:
        '了解 Cosmic Signature 的演绎周期如何在 Arbitrum 上展开，包括校准窗口、落笔、收官和分配轨道。',
      h1: 'Cosmic Signature 演绎周期如何运作',
      summary:
        'Cosmic Signature 的演绎周期是一段开放期：落笔在此汇集，时间机制随之变化，最终签名由此诞生，各项分配则由链上规则确定。',
      sections: [
        {
          heading: '周期开启',
          body: [
            '达到启用时间后，周期等待首笔 ETH 落笔。ETH 开场基础价格在校准窗口中下降；首笔才启动收官倒计时与 CST 首个窗口。起始储备包括上一周期的留存。',
            '后续落笔把当前增量加到已存储的收官时间，即使它已过期；不会从现在重新计时。ETH 落笔尝试加快 CST 价格下降速率，CST 落笔减慢速率并重设窗口上限。',
          ],
        },
        {
          heading: '周期收官',
          body: [
            '本周期最近一次落笔的参与者就是最后署名者。倒计时归零后，最后署名者可优先收官。专属窗口结束后，公开收官将向所有人开放。',
            '收官会铭刻周期结果、更新协议历史，并将周期储备发放至签名分配、锚定派发、星选和公共物品分配等轨道。',
          ],
        },
        {
          heading: '下一周期何时开启',
          body: [
            `收官交易成功时，合约会同时确定下一周期的开启时间。当前的等待期为 ${protocolFacts.currentNextCycleDelayDays} 天。例如，收官倒计时在周二归零，周三才有人成功收官，等待期就从周三算起。`,
            '你可以在[当前周期](currentCycle)查看预定开启时间。合约所有者可调整等待时长，也可在首笔落笔前重新安排开启时间。等待期间无法落笔，但仍可取回此前的分配，取回时间不影响下一周期的安排。',
            '周期开启时，ETH 校准窗口随即开启，首笔落笔的价格开始下降。任何人都可以立即用 ETH 落笔。如果没人落笔，窗口会一直开放，直到首笔 ETH 落笔才会启动完整的收官倒计时。',
          ],
        },
        {
          heading: '为何以周期为核心单位',
          body: [
            '演绎周期让 Cosmic Signature 形成反复展开的公共节奏。每一笔都归入具体周期；每个周期都有开启状态、实时倒计时、当前价格、参与记录、收官窗口和分配结果。',
            '这种结构便于验证。周期尚在推进时，读者可查看当前状态；待其收官后，再回来比对分配记录、画廊作品与统计。周期编号由此成为连接实时参与和历史记录的桥梁。',
          ],
        },
        {
          heading: '周期中会发生哪些变化',
          body: [
            '随着周期推进，落笔价格、收官倒计时、参与 CST 的数量、公共物品记录和领先状态都可能变化。当前周期、统计、分配名录和协调变更等页面会同步呈现这些记录。',
            '周期收官后，相关状态会归入历史。最终签名、获配记录、分配取回、已附加 NFT 和公共物品资助也会进入公开档案，供后续查阅。',
          ],
        },
      ],
    },
    'how-gestures-work': {
      cardTitle: '落笔如何运作',
      cardDescription: 'ETH 与 CST 落笔各需多少、记录什么，又如何延长倒计时。',
      title: 'Cosmic Signature 的落笔如何运作 · Cosmic Signature',
      description:
        '了解 ETH 落笔、CST 落笔、落笔价格与参与 CST，以及每一笔如何塑造 Cosmic Signature 演绎周期。',
      h1: 'Cosmic Signature 的落笔如何运作',
      summary:
        '落笔是 Cosmic Signature 中的链上参与操作，可使用 ETH 或 CST。每一笔都会改变当前演绎周期。',
      sections: [
        {
          heading: '落笔会带来什么',
          body: [
            '每次落笔，你都会成为最后署名者。每笔落笔记录一份加权星选资格，更新坚守记录，并可能为上一笔参与者铭刻参与 CST。V3 按间隔秒数线性计算，合约以最小单位截断；等待本身不会形成可取回余额，必须有下一笔落笔执行。首笔不发放这项 CST，收官也不结算最后一笔之后的累计量。',
            'V3 在链上保存 CST 价格下降速率，窗口时长由上限与速率推算。按当前除数，ETH 落笔尝试将速率增加其百分之一，但必须满足最短窗口检查；CST 落笔将速率减去其 1/101。CST 落笔还会重设上限，取不含溢价的基础花费两倍、配置下限与新速率乘以 180 秒三者中的最大值。该检查不是落笔冷却期。',
          ],
        },
        {
          heading: '附加 Random Walk NFT',
          body: [
            '参与者可在 ETH 落笔时附加一枚未使用的 Random Walk NFT，以获得一次落笔价格减免。Random Walk NFT 也可锚定，从而取得锚定 NFT 星选资格。',
            '即使不连接钱包，也能在公共页面查看这些机制和相关记录。',
          ],
        },
        {
          heading: '落笔是公开信号',
          body: [
            '每次落笔，你都会在演绎周期的签名上留下印记。每一笔都记录在链上，并让你成为最后署名者。使用 CST 落笔，还会让你成为最后 CST 署名者。',
            '每笔记录都可追溯到参与者地址和发生时间，并显示参与 CST、附加 NFT、周期延长及后续分配等信息。',
          ],
        },
        {
          heading: 'ETH、CST 与 Random Walk NFT 的关系',
          body: [
            'ETH 落笔与 CST 落笔相互关联，但承担不同作用。ETH 落笔会汇入周期储备，CST 落笔则通过协议代币表达参与。应用会清楚标注两条路径，让参与者知道当前使用哪种资产，以及它将如何改变周期。',
            '附加 Random Walk NFT 也会写入公开记录。未使用的 Random Walk NFT 可在 ETH 落笔时附加，以获得一次价格减免；已使用的 NFT 会单独标记，方便事后核对。',
          ],
        },
      ],
    },
    'three-body-nft-art': {
      cardTitle: '三体艺术',
      cardDescription: '链上种子与三体物理如何每次都生成同一件作品。',
      title: 'Cosmic Signature 如何生成三体 NFT 艺术 · Cosmic Signature',
      description:
        '从技术层面了解 Cosmic Signature 如何以链上种子与三体物理生成确定性的 NFT 作品。',
      h1: 'Cosmic Signature 如何生成三体 NFT 艺术',
      summary:
        'Cosmic Signature NFT 以链上种子为输入，通过可复现的三体物理渲染管线生成确定性作品。',
      sections: [
        {
          heading: '从链上种子到确定性渲染',
          body: [
            '每枚 Cosmic Signature NFT 的种子与所有权记录保存在链上。图像和视频由链下开源渲染器生成，呈现牛顿引力下的三体运动。复现作品需要种子、对应渲染器版本、配置与兼容工具链；媒体文件并非全部存储在合约中。',
            '创作过程模拟 3 个天体在牛顿引力下的运动。混沌轨迹化作光谱般的轨道痕迹，由此形成协议鲜明的视觉语言。',
          ],
        },
        {
          heading: '开放且可复现',
          body: [
            '链上种子提供可核验的生成起点。配合对应的渲染器版本、配置与兼容工具链，任何人都可尝试重新生成作品。种子本身不保证跨版本、跨机器逐像素一致，也不保证托管图像与视频的服务始终可用。',
            '作品与相关技术均以 CC0 发布，任何人都可自由使用和改编。',
          ],
        },
        {
          heading: '确定性为何对艺术重要',
          body: [
            '三体系统以运动、引力与不稳定轨迹构成 Cosmic Signature 的视觉语言。确定性至关重要，因为作品必须能从公开输入复现，而不依赖不透明的托管渲染器。',
            '确定性管线让收藏者、开发者和研究者能够验证签名图像是否与种子及渲染代码一致。源代码、画廊、代币详情和合约页面也能相互印证。',
          ],
        },
        {
          heading: '从周期历史到视觉身份',
          body: [
            '最终签名不是随意添加的装饰。它是演绎周期的视觉终点，周期历史则赋予图像文化与协议含义。作品由此成为一段公开过程完成后的可见印记。',
            '艺术作品是协议的一部分，不是脱离协议存在的媒体藏品。周期、代币、画廊、渲染管线和公开元数据都指向同一 Cosmic Signature 协议。',
          ],
        },
      ],
    },
    'cosmic-signature-on-arbitrum': {
      cardTitle: '运行于 Arbitrum',
      cardDescription: '协议为何选择以太坊 Layer 2 网络 Arbitrum。',
      title: '运行于 Arbitrum 的 Cosmic Signature · Cosmic Signature',
      description:
        '了解 Cosmic Signature 为何运行于 Arbitrum，以及协议如何借助以太坊 Layer 2 基础设施承载链上艺术。',
      h1: '运行于 Arbitrum 的 Cosmic Signature',
      summary:
        'Cosmic Signature 运行于 Arbitrum，让落笔、周期、NFT 记录与分配都能在以太坊 Layer 2 网络上完成。',
      sections: [
        {
          heading: '为何选择 Arbitrum',
          body: [
            'Arbitrum 在承接以太坊安全性的同时，提供成本更低的执行环境。参与者可能反复落笔并查阅公开状态，因此这一点对协议尤为重要。',
            '应用、合约、统计和画廊都会明确标注 Arbitrum，方便核对协议所在的网络。',
          ],
        },
        {
          heading: '为何要明确标注网络',
          body: [
            'Cosmic Signature 在应用各处明确标注 Arbitrum，因为网络本就是协议身份的一部分。落笔、周期记录、合约地址、CST、NFT 所有权与分配取回，都需要指向具体网络，才能独立查验。',
            '[合约页面](contracts)与[统计页面](statistics)把机制说明连接到链上记录：读者可以先了解协议，再核验实际数据。',
          ],
        },
        {
          heading: '应用页面如何连接 Arbitrum 记录',
          body: [
            '应用页面会将原始链上记录和 API 数据整理成易读信息。分配页面说明获配者与周期结果，锚定页面说明代币状态，公共物品页面说明资助与取回流向，画廊则呈现代币作品。',
            '无需连接钱包或加载完整交互界面，也能了解 Arbitrum 上的协议活动。',
          ],
        },
      ],
    },
    'contracts-security-verification': {
      cardTitle: '合约与验证',
      cardDescription: '在哪里查阅合约与源代码，以及如何自行验证。',
      title: 'Cosmic Signature 合约、安全与验证 · Cosmic Signature',
      description:
        '查阅 Cosmic Signature 智能合约、源代码、验证信息，以及这套 Arbitrum 协议的安全背景。',
      h1: 'Cosmic Signature 合约、安全与验证',
      summary:
        'Cosmic Signature 运行在 Arbitrum One 上的一组合约之上。本指南列出核心合约，介绍自行核验的方法，并说明独立审计的覆盖范围。',
      sections: [
        {
          heading: '协议背后的合约',
          body: [
            'Cosmic Signature 运行在 Arbitrum One 上，链 ID 为 42161。落笔、周期与分配都经由同一个合约：Cosmic Signature 协议。它以可升级代理合约的形式部署，地址保持不变，逻辑则位于代理所指向的实现合约中。CST、两个 NFT 系列和宇宙议会各有自己的地址。',
            '[合约页面](contracts)是官方地址的唯一清单，各金库与钱包也列在其中。任何以 Cosmic Signature 名义出现、却不在此清单上的地址，都应视为非官方地址。',
          ],
        },
        {
          heading: '自行核验合约',
          body: ['以下步骤都无需连接钱包。'],
          steps: [
            '从[合约页面](contracts)在 [Arbiscan](explorer) 上打开地址，确认网络是 Arbitrum One，而不是测试网。',
            '将当前实现与[公开源码](contractsRepository)比对，再到 [Sourcify](sourcify) 查询其自身的验证记录。V3 尚未在 Sourcify 验证；旧版本的匹配记录不能证明新实现。',
            '对于协议合约，打开 Read as Proxy：其中列出的实现合约，应与合约页面上的实现合约地址一致。',
            '在应用中选一条记录，例如一次落笔或一笔分配，再在区块浏览器上该合约的交易中找到同一笔交易。',
          ],
        },
        {
          heading: '审计覆盖的范围',
          body: [
            `2025年末，Hacken 审查了生产合约：驱动每个周期的核心协议、CST 代币、两个 NFT 系列、锚定钱包，以及钱包与系统管理合约。[审计报告](hackenReport)于2026年1月发布，共列出 ${AUDIT_FINDINGS_TOTAL} 项发现，其中没有严重或高危级别问题；在 Hacken 模糊测试的 ${HACKEN_AUDIT.invariants.tested} 项不变量中，${HACKEN_AUDIT.invariants.held} 项保持成立。`,
            '合约仓库还包含 Certora Prover 规范、Solidity SMTChecker 配置、Slither 静态分析和自动化测试套件，[审计页面](audits)逐一附有链接。这些检查只证明或测试它们所声明的属性，仅此而已。',
            '历史审计针对报告所列的代码版本，不自动覆盖后续全部 V2 或 V3 改动。网站、数据服务和艺术渲染器不在该合约审计范围内，不能把过去的审查当作当前整套系统的安全保证。另请阅读[风险披露](riskDisclosures)。',
          ],
        },
      ],
    },
    'cst-token-and-cosmic-council': {
      cardTitle: 'CST 与宇宙议会',
      cardDescription: 'CST 是什么、如何铭刻，以及持有者如何协调协议。',
      title: 'CST 与宇宙议会 · Cosmic Signature',
      description: '了解 CST 代币与落笔、协议协调和宇宙议会之间的关系。',
      h1: 'CST 与宇宙议会',
      summary:
        'CST 是 Cosmic Signature 的 ERC-20 代币。参与落笔时可能铭刻 CST；在宇宙议会中，CST 也可用于协调协议。',
      sections: [
        {
          heading: 'CST 在协议中的作用',
          body: [
            '落笔时可能铭刻参与 CST；CST 也可用于落笔，其价格由专属校准窗口决定。用于落笔的 CST 会直接销毁，永久从供应量中移除，不会汇入资金池。',
            'V3 按经过秒数线性计算参与 CST：秒数乘以链上乘数，再除以以微秒计的周期增量，向下取整到 CST 最小单位。按原始一小时时间增量，约每分钟 1 CST；周期增量变大后，该速率会略降。下一笔落笔把计算出的全额铭刻给上一笔参与者；首笔不发放，收官也不结算最后一笔之后的累计量。',
            '完成委托后，CST 可在宇宙议会中用作协调权重；持有者也可将权重委托给自己。参与者依照链上规则协调协议变更。',
          ],
        },
        {
          heading: 'CST 如何连接参与与协调',
          body: [
            'CST 用于协议参与和协调。参与者可通过落笔铭刻 CST，也可使用 CST 落笔；完成委托后，CST 则对应宇宙议会中的协调权重。CST 是协议代币，不代表股权。',
            '在应用中，CST 可用于落笔、委托权重和协调协议。相关页面只说明其协议用途，不暗示价格走势。',
          ],
        },
        {
          heading: '协调记录',
          body: [
            '宇宙议会让 CST 持有者依照链上规则协调协议变更。协调变更及相关应用页面会公开参数变更历史，帮助读者理解协议如何演进。',
            '宇宙议会只能行使实际授予它的权限，目前并不拥有核心协议。V3 不会自动移交或放弃所有权；每个所有者角色都需要单独的链上操作。',
          ],
        },
      ],
    },
    'anchoring-nfts': {
      cardTitle: '锚定 NFT',
      cardDescription: '已锚定的 NFT 如何分享每个周期的锚定派发，以及解锚的规则。',
      title: '锚定 Cosmic Signature NFT · Cosmic Signature',
      description:
        '了解 Cosmic Signature NFT 的锚定机制、ETH 锚定派发，以及 Random Walk NFT 的参与资格。',
      h1: '锚定 Cosmic Signature NFT',
      summary:
        '锚定后，Cosmic Signature NFT 可参与 ETH 锚定派发，Random Walk NFT 则可获得锚定 NFT 星选资格。',
      sections: [
        {
          heading: '锚定派发',
          body: [
            'Cosmic Signature NFT 可锚定至协议。锚定后，它们会按协议规则参与该周期的 ETH 锚定派发；累积的 ETH 可在解锚时取回。',
            'Random Walk NFT 的锚定用途不同：锚定后可获得锚定 NFT 星选资格，但不会参与 ETH 锚定派发。',
            '无论 Cosmic Signature 还是 Random Walk，每枚 NFT 都只能锚定一次。解锚时可取回 NFT 和累积的锚定派发，但此后无法再次锚定这枚 NFT。',
          ],
        },
        {
          heading: '锚定公开了什么',
          body: [
            '无论是刚完成铭刻，还是从其他地址获得，持有者都可将 NFT 锚定至协议。公开锚定页面会展示锚定与解锚操作、已锚定代币数量、派发记录，以及相关的 Random Walk NFT 活动。',
            '锚定是公开的协议机制。无需连接钱包，也能查看已锚定代币数量和派发记录。',
          ],
        },
        {
          heading: 'Cosmic Signature 与 Random Walk NFT 的不同作用',
          body: [
            'Cosmic Signature NFT 锚定后可参与 ETH 锚定派发；Random Walk NFT 锚定后则获得锚定 NFT 星选资格。未使用的 Random Walk NFT 还可在 ETH 落笔时附加一次，以减免落笔价格。',
            '页面会清楚标注代币类型，并链接至统计、画廊和当前周期页面，方便核对相关记录。',
          ],
        },
      ],
    },
    'protocol-guild-public-goods': {
      cardTitle: '公共物品与 Protocol Guild',
      cardDescription: '每份周期储备中的一部分如何流向以太坊核心贡献者。',
      title: 'Cosmic Signature 与以太坊公共物品 · Cosmic Signature',
      description:
        '了解 Cosmic Signature 如何将公共物品分配转拨至 Protocol Guild，为以太坊核心贡献者提供资助。',
      h1: 'Cosmic Signature 与以太坊公共物品',
      summary:
        'Cosmic Signature：收官时，协议尝试将固定 ETH 份额转入公共物品金库。任何人都可另发一笔交易，将金库余额转给目前的受益方 Protocol Guild，支持以太坊核心贡献者。金库所有者可更改受益方。',
      sections: [
        {
          heading: 'Protocol Guild 分配',
          body: [
            '收官时，协议尝试将固定 ETH 份额转入公共物品金库。任何人都可另发一笔交易，将金库余额转给目前的受益方 Protocol Guild，支持以太坊核心贡献者。金库所有者可更改受益方。',
            '这说明公共物品分配是协议设计的一部分，而不是应用界面中的附带说明。',
          ],
        },
        {
          heading: '公共物品为何属于协议本身',
          body: [
            `当前公共物品份额为周期储备的 ${protocolFacts.publicGoodsPercentage}%。收官时，合约尝试将其转入公共物品金库；任何人随后都可另发一笔交易，将金库余额转给当前受益方 Protocol Guild。核心合约转入金库失败时，该份额可留在储备中而不阻止收官。受益方可由金库所有者更改；宇宙议会不会自动取得该权限。`,
            '公共物品页面会列出资助、取回和受益方记录，方便核验资金流向及其与周期参与的关系。',
          ],
        },
        {
          heading: '如何核验公共物品流向',
          body: [
            '公共物品资助页面记录存入金额，取回页面记录从金库转拨的资金；合约页面提供地址，统计页面则给出汇总背景。',
            'Cosmic Signature 仅说明公开记录中的资金流向，不对税务处理或法律地位作任何暗示。',
          ],
        },
      ],
    },
    'collecting-and-trading-cosmic-signature': {
      cardTitle: '收藏与交易',
      cardDescription: 'NFT 与 CST 在哪里交易，以及交易前需要核对什么。',
      title: '收藏与交易 Cosmic Signature NFT 和 CST · Cosmic Signature',
      description:
        '了解 Cosmic Signature 资产可在哪里交易：Axiom Zero NFT 市场不收平台费，可在 Arbitrum 上通过 Uniswap 兑换 CST，Chaos Zero 则提供周期预测市场。',
      h1: '收藏与交易 Cosmic Signature',
      summary:
        'Cosmic Signature NFT 可在 Axiom Zero 交易。该市场专注于 Arbitrum 上公平发布的生成艺术，不收平台费。CST 可在 Uniswap 交易；Chaos Zero 则为每个演绎周期开设预测市场。',
      sections: [
        {
          heading: '资产在哪里交易',
          body: [
            'Cosmic Signature NFT 是 Arbitrum 上的标准 ERC-721 代币，主要在 Axiom Zero 交易。Axiom Zero 专注于采用公平发布机制的生成艺术，不收平台费；每次挂单或成交都通过单笔链上交易完成，卖方收到全部成交金额。市场收录 Cosmic Signature 和 Random Walk 两个 Axiom Zero 系列，页面价格均直接来自已验证的市场合约。',
            'CST 是标准的 ERC-20 代币，可在 Arbitrum 上通过 Uniswap 交易。两类资产都采用开放代币标准，因此任何支持 ERC-721 或 ERC-20 的 Arbitrum 市场或兑换平台都可处理。交易前，务必以官方合约页面核对地址。',
          ],
        },
        {
          heading: 'Chaos Zero 预测市场',
          body: chaosZeroParagraphs,
        },
        {
          heading: '锚定状态如何影响收藏',
          body: [
            '除了作品本身，锚定还为 Cosmic Signature 与 Random Walk NFT 增加了一项会影响收藏判断的链上状态。每枚 NFT 一生仅可锚定至协议一次，解锚后便永久失去这项资格。尚未锚定的 NFT 仍保留唯一一次锚定机会，收藏者通常会关注这一点。',
            'Axiom Zero 会从锚定合约实时读取状态，将每枚代币标为从未锚定或已锚定；每个系列内也可按该状态筛选代币。这样一来，市场中的代币说明便与应用展示的链上锚定记录保持一致。',
          ],
        },
        {
          heading: '如何核验交易场所与地址',
          body: [
            '交易前，先在应用的合约页面确认官方地址，再与市场中的系列地址或兑换平台上的代币地址逐一比对。应用页眉、页脚与网站地图均提供 Axiom Zero、Chaos Zero 和 Uniswap 的官方链接，因此始终可以循着官方导航抵达正确地址。',
            '请核对 CST 地址是否与公布的代币合约地址一致。判定结果的合约直接读取 Arbitrum 上 Cosmic Signature 的周期数据。',
          ],
        },
      ],
    },
    // lexicon-allow-start: 保留明确的否认措辞。
    'not-a-lottery-not-an-investment': {
      cardTitle: '它不是什么',
      cardDescription: '这套协议不是什么，以及这一区别为何重要。',
      title: 'Cosmic Signature 是彩票、赌场或投资产品吗？ · Cosmic Signature',
      description: 'Cosmic Signature 是程序化链上艺术协议，不是彩票、赌场、赌博产品或投资产品。',
      h1: 'Cosmic Signature 是彩票、赌场或投资产品吗？',
      summary: 'Cosmic Signature 是程序化链上艺术协议。它不是彩票、赌场、赌博产品或投资产品。',
      sections: [
        {
          heading: '直接说明',
          body: [
            '参与者在演绎周期中落笔。周期收官后，协议会按既定轨道发放分配。这里没有庄家，没有荷官，也没有赌注。',
            'CST 在协议中体现参与和协调权重。它不代表股权、利润分成、股息或投资合同。Cosmic Signature 不对代币价格或未来市场走势作任何陈述。',
          ],
        },
        {
          heading: '为何明确否认',
          body: [
            '本页直接说明 Cosmic Signature 不属于彩票、赌场、赌博或投资产品，避免读者误解协议性质。',
            '理解 Cosmic Signature，首先要看它是什么：程序化链上艺术协议。参与者落笔，周期收官，确定性作品完成铭刻，分配按公开规则发放。',
          ],
        },
        {
          heading: '如何理解分配措辞',
          body: [
            '这里所说的分配，是指周期收官后由协议按规则发放的资产，不代表利润分成、股息权、股权或任何承诺的财务回报。参与前，请阅读风险披露和服务条款。',
            '无需连接钱包，也能阅读协议说明、服务条款和风险披露。',
          ],
        },
      ],
    },
    // lexicon-allow-end
  },
} satisfies LearnText;
