import { chaosZeroParagraphs } from '@/content/chaos-zero/text.zh-HK';
import { AUDIT_FINDINGS_TOTAL, HACKEN_AUDIT } from '@/content/legal/audit';
import { protocolFacts } from '@/content/protocol-facts';

import type { LearnText } from './structure';

/** 附加在每篇中文文章末尾的共享附錄章節。 */
/** 中文「學習」欄目文案，以 structure.ts 中的骨架為鍵。 */
export const learnTextZhHk = {
  hub: {
    meta: {
      title: '了解 Cosmic Signature · 鏈上藝術、演繹週期與 Arbitrum',
      description:
        '了解 Cosmic Signature 的運作原理：演繹週期、落筆、CST、三體 NFT 藝術、Arbitrum 合約、錨定、公共物品與風險釋疑。',
    },
    h1: '了解 Cosmic Signature',
    intro:
      '這裏彙集了一組簡明指南，帶你讀懂 Cosmic Signature。這套程序化鏈上藝術協議運行於 Arbitrum；參與者在演繹週期中落筆，共同塑造確定性的三體 NFT 藝術。',
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: '學習',
    },
    groups: {
      start: {
        title: '由這裏開始',
        description: '四篇指南，講清協議是什麼、週期如何運轉、落筆做什麼，以及作品從何而來。',
      },
      mechanics: {
        title: '運作機制',
        description: '協議所在的鏈、合約、CST 與宇宙議會，以及錨定。',
      },
      context: {
        title: '背景',
        description: '公共物品、收藏與交易作品的去處，以及協議不是什麼。',
      },
    },
    whitePaper: {
      eyebrow: '完整參考',
      readLabel: '閱讀白皮書',
    },
    quizCta: {
      heading: '自認已經讀懂協議了？',
      body: '一百道題，三個層級，全部出自白皮書。每道題都附有規則講解與原文章節，方便邊答邊學。',
      linkLabel: '開始知識測驗',
    },
  },
  articleUi: {
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: '學習',
    },
    guideTemplate: '第 {number} 篇，共 {total} 篇',
    readingTimeTemplate: '約 {minutes} 分鐘讀完',
    nextGuideLabel: '下一篇指南',
    contents: {
      railLabel: '本頁內容',
      openLabel: '目錄',
      backToTopLabel: '返回頁頂',
    },
    headingLinkTemplate: '本節連結：{title}',
    relatedResourcesHeading: '相關資源',
    contractsFigure: {
      title: 'Arbitrum One 上的核心合約',
      caption: '每個地址都可在 Arbiscan 上打開。合約頁面列出全部官方地址，包括各金庫與錢包。',
    },
  },
  articles: {
    'what-is-cosmic-signature': {
      cardTitle: '協議是什麼',
      cardDescription: '運行於 Arbitrum 的程序化藝術，由每個演繹週期的落筆共同塑造。',
      title: '什麼是 Cosmic Signature？ · Cosmic Signature',
      description:
        'Cosmic Signature 是運行於 Arbitrum 的程序化鏈上藝術協議；參與者在演繹週期中落筆，共同塑造確定性的三體 NFT 作品。',
      h1: '什麼是 Cosmic Signature？',
      summary:
        'Cosmic Signature 是運行於 Arbitrum 的程序化鏈上藝術協議。參與者在演繹週期中落筆，每一筆都會寫入鏈上記錄，共同塑造由鏈上數據生成的確定性 Cosmic Signature NFT 作品。',
      sections: [
        {
          heading: '簡明定義',
          body: [
            'Cosmic Signature 將鏈上參與、確定性藝術生成與協議分配融為一體。協議運行於 Arbitrum——以太坊 Layer 2 網絡，重要操作和記錄都可在鏈上查驗。',
            '每個演繹週期都會彙集一系列落筆。週期收官後，最終簽名將銘刻為 NFT 作品，週期儲備則按協議規則發放至各條分配軌道，其中包括目前轉撥給 Protocol Guild 的公共物品分配。',
          ],
        },
        {
          heading: '名稱為何重要',
          body: [
            '名稱中的 Signature，指每個週期最終生成的作品。每一筆都會改變週期狀態，並隨最終簽名一同寫入協議歷史。',
          ],
        },
        {
          heading: '協議有何獨特之處',
          body: [
            'Cosmic Signature 不只是畫廊或智能合約介面。它以演繹週期串聯公開鏈上操作、確定性視覺輸出和分配機制。每個週期的最終簽名都來自公開的共同參與，而非一次孤立的銘刻操作。',
            '理解協議，可以從目前週期、最終簽名、CST、錨定、宇宙議會和公共物品分配這些核心概念入手。所有記錄都可回溯至 Arbitrum。',
          ],
        },
        {
          heading: '如何閱讀公開數據',
          body: [
            '無需連接錢包，你也能在應用程式中查看目前週期、統計、獲配者、合約地址、畫廊記錄和資助記錄：每個數字都來自 Arbitrum 上的公開記錄。',
            '在這裏讀懂規則，再到應用程式中查看它在目前週期裏如何生效：此刻的落筆價格、剩餘時間，以及已經記錄下的一切。',
          ],
        },
      ],
    },
    'how-the-performance-cycle-works': {
      cardTitle: '演繹週期',
      cardDescription: '一個週期如何開啟、依倒數推進、完成收官並分配週期儲備。',
      title: 'Cosmic Signature 演繹週期如何運作 · Cosmic Signature',
      description:
        '了解 Cosmic Signature 的演繹週期如何在 Arbitrum 上展開，包括校準窗口、落筆、收官和分配軌道。',
      h1: 'Cosmic Signature 演繹週期如何運作',
      summary:
        'Cosmic Signature 的演繹週期是一段開放期：落筆在此彙集，時間機制隨之變化，最終簽名由此誕生，各項分配則由鏈上規則確定。',
      sections: [
        {
          heading: '週期開啟',
          body: [
            '到達啟用時間後，週期等待首筆 ETH 落筆。ETH 開場基礎價格在校準窗口下降；首筆才啟動收官倒數與首個 CST 窗口。起始儲備包括上一週期的留存。',
            '後續落筆會把目前增量加到已儲存的收官時間，即使時間已過，亦不會從現在重新計時。ETH 落筆嘗試加快 CST 價格下降速率，CST 落筆減慢速率並重設窗口上限。',
          ],
        },
        {
          heading: '週期收官',
          body: [
            '本週期最近一次落筆的參與者便是最後署名者。倒數歸零後，最後署名者可優先收官。專屬窗口結束後，公開收官將向所有人開放。',
            '收官會銘刻週期結果、更新協議歷史，並將週期儲備發放至簽名分配、錨定派發、星選和公共物品分配等軌道。',
          ],
        },
        {
          heading: '下一個週期何時開放',
          body: [
            `收官交易成功時，合約會同時訂下下一個週期的開放時間。目前的等候期為 ${protocolFacts.currentNextCycleDelayDays} 天。舉例說，收官倒數在星期二歸零，直至星期三才有人成功收官，等候期便由星期三起計。`,
            '你可在[目前週期](currentCycle)查看預定開放時間。合約所有者可調整等候時間，亦可在首筆落筆前更改開放時間。等候期間不能落筆，但仍可取回早前的分配，何時取回都不影響下個週期的安排。',
            '週期開放時，ETH 校準窗口隨即開啟，首筆落筆的價格開始下降。任何人都可以即時用 ETH 落筆。若無人落筆，週期會維持開放，直至首筆 ETH 落筆才開始完整的收官倒數。',
          ],
        },
        {
          heading: '為何以週期為核心單位',
          body: [
            '演繹週期讓 Cosmic Signature 形成反覆展開的公共節奏。每一筆都歸入具體週期；每個週期都有開啟狀態、即時倒數、目前價格、參與記錄、收官窗口和分配結果。',
            '這種結構便於驗證。週期尚在推進時，讀者可查看目前狀態；待其收官後，再回來比對分配記錄、畫廊作品與統計。週期編號由此成為連接即時參與和歷史記錄的橋樑。',
          ],
        },
        {
          heading: '週期中會發生哪些變化',
          body: [
            '隨着週期推進，落筆價格、收官倒數、參與 CST 的數量、公共物品記錄和領先狀態都可能變化。目前週期、統計、分配名錄和協調變更等頁面會同步呈現這些記錄。',
            '週期收官後，相關狀態會歸入歷史。最終簽名、獲配記錄、分配取回、已附加 NFT 和公共物品資助也會進入公開檔案，供後續查閱。',
          ],
        },
      ],
    },
    'how-gestures-work': {
      cardTitle: '落筆如何運作',
      cardDescription: 'ETH 與 CST 落筆各需多少、記錄什麼，又如何延長倒數。',
      title: 'Cosmic Signature 的落筆如何運作 · Cosmic Signature',
      description:
        '了解 ETH 落筆、CST 落筆、落筆價格與參與 CST，以及每一筆如何塑造 Cosmic Signature 演繹週期。',
      h1: 'Cosmic Signature 的落筆如何運作',
      summary:
        '落筆是 Cosmic Signature 中的鏈上參與操作，可使用 ETH 或 CST。每一筆都會改變目前演繹週期。',
      sections: [
        {
          heading: '落筆會帶來什麼',
          body: [
            '每次落筆，你便會成為最後署名者。每筆落筆會記錄一份加權星選資格、更新堅守紀錄，並可能為上一筆參與者銘刻參與 CST。V3 按間隔秒數線性計算，再以合約最小單位截斷。等待本身不構成可取回餘額，須有下一筆執行才會銘刻。首筆不發放這項 CST，收官亦不結算最後一筆之後的累積量。',
            'V3 在鏈上保存 CST 價格下降速率，再由上限與速率推算窗口時長。按目前除數，ETH 落筆會嘗試將速率增加百分之一，但須通過最短窗口檢查；CST 落筆則將速率減去其 1/101。CST 落筆亦會重設上限，取不含溢價的基礎花費兩倍、設定下限與新速率乘以 180 秒三者最大值。這項檢查並非落筆冷卻期。',
          ],
        },
        {
          heading: '附加 Random Walk NFT',
          body: [
            '參與者可在 ETH 落筆時附加一枚未使用的 Random Walk NFT，以獲得一次落筆價格減免。Random Walk NFT 也可錨定，從而取得錨定 NFT 星選資格。',
            '即使不連接錢包，也能在公共頁面查看這些機制和相關記錄。',
          ],
        },
        {
          heading: '落筆是公開信號',
          body: [
            '每次落筆，你都會在演繹週期的簽名上留下印記。每一筆都會記錄在鏈上，讓你成為最後署名者。如以 CST 落筆，你亦會成為最後 CST 署名者。',
            '每筆記錄都可追溯到參與者地址和發生時間，並顯示參與 CST、附加 NFT、週期延長及後續分配等資訊。',
          ],
        },
        {
          heading: 'ETH、CST 與 Random Walk NFT 的關係',
          body: [
            'ETH 落筆與 CST 落筆相互關聯，但承擔不同作用。ETH 落筆會匯入週期儲備，CST 落筆則透過協議代幣表達參與。應用程式會清楚標註兩條路徑，讓參與者知道目前使用哪種資產，以及它將如何改變週期。',
            '附加 Random Walk NFT 也會寫入公開記錄。未使用的 Random Walk NFT 可在 ETH 落筆時附加，以獲得一次價格減免；已使用的 NFT 會單獨標記，方便事後核對。',
          ],
        },
      ],
    },
    'three-body-nft-art': {
      cardTitle: '三體藝術',
      cardDescription: '鏈上種子與三體物理如何每次都生成同一件作品。',
      title: 'Cosmic Signature 如何生成三體 NFT 藝術 · Cosmic Signature',
      description:
        '從技術層面了解 Cosmic Signature 如何以鏈上種子與三體物理生成確定性的 NFT 作品。',
      h1: 'Cosmic Signature 如何生成三體 NFT 藝術',
      summary:
        'Cosmic Signature NFT 以鏈上種子為輸入，透過可復現的三體物理渲染管線生成確定性作品。',
      sections: [
        {
          heading: '從鏈上種子到確定性渲染',
          body: [
            '每枚 Cosmic Signature NFT 的種子與所有權紀錄保存在鏈上。圖像和影片由鏈下開源渲染器生成，呈現牛頓引力下的三體運動。重現作品需要種子、對應渲染器版本、設定與兼容工具鏈；媒體檔案並非全部儲存在合約中。',
            '創作過程模擬 3 個天體在牛頓引力下的運動。混沌軌跡化作光譜般的軌道痕跡，由此形成協議鮮明的視覺語言。',
          ],
        },
        {
          heading: '開放且可復現',
          body: [
            '鏈上種子提供可核實的生成起點。配合對應渲染器版本、設定與兼容工具鏈，任何人均可嘗試重新生成作品。種子本身不保證跨版本、跨機器逐像素一致，亦不保證託管圖像與影片的服務隨時可用。',
            '作品與相關技術均以 CC0 發佈，任何人都可自由使用和改編。',
          ],
        },
        {
          heading: '確定性為何對藝術重要',
          body: [
            '三體系統以運動、引力與不穩定軌跡構成 Cosmic Signature 的視覺語言。確定性至關重要，因為作品必須能從公開輸入復現，而不依賴不透明的託管渲染器。',
            '確定性管線讓收藏者、開發者和研究者能夠驗證簽名圖像是否與種子及渲染代碼一致。源代碼、畫廊、代幣詳情和合約頁面也能相互印證。',
          ],
        },
        {
          heading: '從週期歷史到視覺身份',
          body: [
            '最終簽名不是隨意添加的裝飾。它是演繹週期的視覺終點，週期歷史則賦予圖像文化與協議含義。作品由此成為一段公開過程完成後的可見印記。',
            '藝術作品是協議的一部分，不是脫離協議存在的媒體藏品。週期、代幣、畫廊、渲染管線和公開元數據都指向同一 Cosmic Signature 協議。',
          ],
        },
      ],
    },
    'cosmic-signature-on-arbitrum': {
      cardTitle: '運行於 Arbitrum',
      cardDescription: '協議為何選擇以太坊 Layer 2 網絡 Arbitrum。',
      title: '運行於 Arbitrum 的 Cosmic Signature · Cosmic Signature',
      description:
        '了解 Cosmic Signature 為何運行於 Arbitrum，以及協議如何藉助以太坊 Layer 2 基礎設施承載鏈上藝術。',
      h1: '運行於 Arbitrum 的 Cosmic Signature',
      summary:
        'Cosmic Signature 運行於 Arbitrum，讓落筆、週期、NFT 記錄與分配都能在以太坊 Layer 2 網絡上完成。',
      sections: [
        {
          heading: '為何選擇 Arbitrum',
          body: [
            'Arbitrum 在承接以太坊安全性的同時，提供成本更低的執行環境。參與者可能反覆落筆並查閱公開狀態，因此這一點對協議尤為重要。',
            '應用程式、合約、統計和畫廊都會明確標註 Arbitrum，方便核對協議所在的網絡。',
          ],
        },
        {
          heading: '為何要明確標註網絡',
          body: [
            'Cosmic Signature 在應用程式各處明確標註 Arbitrum，因為網絡本就是協議身份的一部分。落筆、週期記錄、合約地址、CST、NFT 所有權與分配取回，都需要指向具體網絡，才能獨立查驗。',
            '[合約頁面](contracts)與[統計頁面](statistics)把機制說明連接到鏈上記錄：讀者可以先了解協議，再核實實際數據。',
          ],
        },
        {
          heading: '應用程式頁面如何連接 Arbitrum 記錄',
          body: [
            '應用程式頁面會將原始鏈上記錄和 API 數據整理成易讀資訊。分配頁面說明獲配者與週期結果，錨定頁面說明代幣狀態，公共物品頁面說明資助與取回流向，畫廊則呈現代幣作品。',
            '無需連接錢包或載入完整互動介面，也能了解 Arbitrum 上的協議活動。',
          ],
        },
      ],
    },
    'contracts-security-verification': {
      cardTitle: '合約與驗證',
      cardDescription: '在哪裏查閱合約與源代碼，以及如何自行驗證。',
      title: 'Cosmic Signature 合約、安全與驗證 · Cosmic Signature',
      description:
        '查閱 Cosmic Signature 智能合約、源代碼、驗證資訊，以及這套 Arbitrum 協議的安全背景。',
      h1: 'Cosmic Signature 合約、安全與驗證',
      summary:
        'Cosmic Signature 運作於 Arbitrum One 上的一組合約。本指南列出核心合約，介紹自行核驗的方法，並說明獨立審計的涵蓋範圍。',
      sections: [
        {
          heading: '協議背後的合約',
          body: [
            'Cosmic Signature 運作於 Arbitrum One，鏈 ID 為 42161。落筆、週期與分配都經由同一個合約：Cosmic Signature 協議。它以可升級代理合約的形式部署，地址保持不變，邏輯則位於代理所指向的實現合約裏。CST、兩個 NFT 系列和宇宙議會各有自己的地址。',
            '[合約頁面](contracts)是官方地址的唯一清單，各金庫與錢包也列在其中。任何以 Cosmic Signature 名義出現、卻不在此清單上的地址，都應視為非官方地址。',
          ],
        },
        {
          heading: '自行核驗合約',
          body: ['以下步驟都無需連接錢包。'],
          steps: [
            '從[合約頁面](contracts)在 [Arbiscan](explorer) 上打開地址，確認網絡是 Arbitrum One，而不是測試網。',
            '將目前實作與[公開原始碼](contractsRepository)比對，再到 [Sourcify](sourcify) 查詢該實作的驗證紀錄。V3 尚未在 Sourcify 驗證，舊版本的匹配紀錄不能證明新實作。',
            '對於協議合約，打開 Read as Proxy：其中列出的實現合約，應與合約頁面上的實現合約地址一致。',
            '在應用程式中選一筆記錄，例如一次落筆或一筆分配，再在區塊瀏覽器上該合約的交易中找到同一筆交易。',
          ],
        },
        {
          heading: '審計涵蓋的範圍',
          body: [
            `2025年末，Hacken 審查了生產合約：驅動每個週期的核心協議、CST 代幣、兩個 NFT 系列、錨定錢包，以及錢包與系統管理合約。[審計報告](hackenReport)於2026年1月發佈，共列出 ${AUDIT_FINDINGS_TOTAL} 項發現，其中沒有嚴重或高危級別問題；在 Hacken 模糊測試的 ${HACKEN_AUDIT.invariants.tested} 項不變量中，${HACKEN_AUDIT.invariants.held} 項保持成立。`,
            '合約儲存庫還包含 Certora Prover 規格、Solidity SMTChecker 設定、Slither 靜態分析和自動化測試套件，[審計頁面](audits)逐一附有連結。這些檢查只證明或測試它們所聲明的屬性，僅此而已。',
            '歷史審計針對報告列出的程式碼版本，不會自動涵蓋其後全部 V2 或 V3 改動。網站、數據服務與藝術渲染器不在該合約審計範圍，不能把過去的審查當作目前整套系統的安全保證。另請閱讀[風險披露](riskDisclosures)。',
          ],
        },
      ],
    },
    'cst-token-and-cosmic-council': {
      cardTitle: 'CST 與宇宙議會',
      cardDescription: 'CST 是什麼、如何銘刻，以及持有者如何協調協議。',
      title: 'CST 與宇宙議會 · Cosmic Signature',
      description: '了解 CST 代幣與落筆、協議協調和宇宙議會之間的關係。',
      h1: 'CST 與宇宙議會',
      summary:
        'CST 是 Cosmic Signature 的 ERC-20 代幣。參與落筆時可能銘刻 CST；在宇宙議會中，CST 也可用於協調協議。',
      sections: [
        {
          heading: 'CST 在協議中的作用',
          body: [
            '落筆時可能銘刻參與 CST；CST 也可用於落筆，其價格由專屬校準窗口決定。用於落筆的 CST 會直接銷燬，永久從供應量中移除，不會匯入資金池。',
            'V3 按經過秒數線性計算參與 CST：秒數乘以鏈上乘數，再除以微秒計的週期增量，向下取整至 CST 最小單位。以原始一小時增量計，約每分鐘 1 CST；週期增量變大後，速率會略降。下一筆會把全額銘刻給上一筆參與者；首筆不發放，收官亦不結算最後一筆之後的累積量。',
            '完成委託後，CST 可在宇宙議會中用作協調權重；持有者也可將權重委託給自己。參與者依照鏈上規則協調協議變更。',
          ],
        },
        {
          heading: 'CST 如何連接參與與協調',
          body: [
            'CST 用於協議參與和協調。參與者可透過落筆銘刻 CST，也可使用 CST 落筆；完成委託後，CST 則對應宇宙議會中的協調權重。CST 是協議代幣，不代表股權。',
            '在應用程式中，CST 可用於落筆、委託權重和協調協議。相關頁面只說明其協議用途，不暗示價格走勢。',
          ],
        },
        {
          heading: '協調記錄',
          body: [
            '宇宙議會讓 CST 持有者依照鏈上規則協調協議變更。協調變更及相關應用程式頁面會公開參數變更歷史，幫助讀者理解協議如何演進。',
            '宇宙議會只能行使實際授予的權限，目前不擁有核心協議。V3 不會自動移交或放棄所有權，每個所有者角色均須分別執行鏈上操作。',
          ],
        },
      ],
    },
    'anchoring-nfts': {
      cardTitle: '錨定 NFT',
      cardDescription: '已錨定的 NFT 如何分享每個週期的錨定派發，以及解錨的規則。',
      title: '錨定 Cosmic Signature NFT · Cosmic Signature',
      description:
        '了解 Cosmic Signature NFT 的錨定機制、ETH 錨定派發，以及 Random Walk NFT 的參與資格。',
      h1: '錨定 Cosmic Signature NFT',
      summary:
        '錨定後，Cosmic Signature NFT 可參與 ETH 錨定派發，Random Walk NFT 則可獲得錨定 NFT 星選資格。',
      sections: [
        {
          heading: '錨定派發',
          body: [
            'Cosmic Signature NFT 可錨定至協議。錨定後，它們會按協議規則參與該週期的 ETH 錨定派發；累積的 ETH 可在解錨時取回。',
            'Random Walk NFT 的錨定用途不同：錨定後可獲得錨定 NFT 星選資格，但不會參與 ETH 錨定派發。',
            '無論 Cosmic Signature 還是 Random Walk，每枚 NFT 都只能錨定一次。解錨時可取回 NFT 和累積的錨定派發，但此後無法再次錨定這枚 NFT。',
          ],
        },
        {
          heading: '錨定公開了什麼',
          body: [
            '無論是剛完成銘刻，還是從其他地址獲得，持有者都可將 NFT 錨定至協議。公開錨定頁面會展示錨定與解錨操作、已錨定代幣數量、派發記錄，以及相關的 Random Walk NFT 活動。',
            '錨定是公開的協議機制。無需連接錢包，也能查看已錨定代幣數量和派發記錄。',
          ],
        },
        {
          heading: 'Cosmic Signature 與 Random Walk NFT 的不同作用',
          body: [
            'Cosmic Signature NFT 錨定後可參與 ETH 錨定派發；Random Walk NFT 錨定後則獲得錨定 NFT 星選資格。未使用的 Random Walk NFT 還可在 ETH 落筆時附加一次，以減免落筆價格。',
            '頁面會清楚標註代幣類型，並連結至統計、畫廊和目前週期頁面，方便核對相關記錄。',
          ],
        },
      ],
    },
    'protocol-guild-public-goods': {
      cardTitle: '公共物品與 Protocol Guild',
      cardDescription: '每份週期儲備中的一部分如何流向以太坊核心貢獻者。',
      title: 'Cosmic Signature 與以太坊公共物品 · Cosmic Signature',
      description:
        '了解 Cosmic Signature 如何將公共物品分配轉撥至 Protocol Guild，為以太坊核心貢獻者提供資助。',
      h1: 'Cosmic Signature 與以太坊公共物品',
      summary:
        'Cosmic Signature：收官時，協議會嘗試將固定 ETH 份額轉入公共物品金庫。其後任何人均可另發一筆交易，將餘額轉給目前受益方 Protocol Guild，支持以太坊核心貢獻者。金庫所有者可更改受益方。',
      sections: [
        {
          heading: 'Protocol Guild 分配',
          body: [
            '收官時，協議會嘗試將固定 ETH 份額轉入公共物品金庫。其後任何人均可另發一筆交易，將餘額轉給目前受益方 Protocol Guild，支持以太坊核心貢獻者。金庫所有者可更改受益方。',
            '這說明公共物品分配是協議設計的一部分，而不是應用程式介面中的附帶說明。',
          ],
        },
        {
          heading: '公共物品為何屬於協議本身',
          body: [
            `目前公共物品份額為週期儲備的 ${protocolFacts.publicGoodsPercentage}%。收官時，合約會嘗試轉入公共物品金庫；其後任何人均可另發一筆交易，將金庫餘額轉給目前受益方 Protocol Guild。核心合約轉入失敗時，該份額可留在儲備而不阻止收官。金庫所有者可更改受益方，宇宙議會不會自動取得這項權限。`,
            '公共物品頁面會列出資助、取回和受益方記錄，方便核實資金流向及其與週期參與的關係。',
          ],
        },
        {
          heading: '如何核實公共物品流向',
          body: [
            '公共物品資助頁面記錄存入金額，取回頁面記錄從金庫轉撥的資金；合約頁面提供地址，統計頁面則給出彙總背景。',
            'Cosmic Signature 僅說明公開記錄中的資金流向，不對稅務處理或法律地位作任何暗示。',
          ],
        },
      ],
    },
    'collecting-and-trading-cosmic-signature': {
      cardTitle: '收藏與交易',
      cardDescription: 'NFT 與 CST 在哪裏交易，以及交易前需要核對什麼。',
      title: '收藏與交易 Cosmic Signature NFT 和 CST · Cosmic Signature',
      description:
        '了解 Cosmic Signature 資產可在哪裏交易：Axiom Zero NFT 市場不收平台費，可在 Arbitrum 上透過 Uniswap 兌換 CST，Chaos Zero 則提供週期預測市場。',
      h1: '收藏與交易 Cosmic Signature',
      summary:
        'Cosmic Signature NFT 可在 Axiom Zero 交易。該市場專注於 Arbitrum 上公平發佈的生成藝術，不收平台費。CST 可在 Uniswap 交易；Chaos Zero 則為每個演繹週期開設預測市場。',
      sections: [
        {
          heading: '資產在哪裏交易',
          body: [
            'Cosmic Signature NFT 是 Arbitrum 上的標準 ERC-721 代幣，主要在 Axiom Zero 交易。Axiom Zero 專注於採用公平發佈機制的生成藝術，不收平台費；每次掛單或成交都透過單筆鏈上交易完成，賣方收到全部成交金額。市場收錄 Cosmic Signature 和 Random Walk 兩個 Axiom Zero 系列，頁面價格均直接來自已驗證的市場合約。',
            'CST 是標準的 ERC-20 代幣，可在 Arbitrum 上透過 Uniswap 交易。兩類資產都採用開放代幣標準，因此任何支援 ERC-721 或 ERC-20 的 Arbitrum 市場或兌換平台都可處理。交易前，務必以官方合約頁面核對地址。',
          ],
        },
        {
          heading: 'Chaos Zero 預測市場',
          body: chaosZeroParagraphs,
        },
        {
          heading: '錨定狀態如何影響收藏',
          body: [
            '除了作品本身，錨定還為 Cosmic Signature 與 Random Walk NFT 增加了一項會影響收藏判斷的鏈上狀態。每枚 NFT 一生僅可錨定至協議一次，解錨後便永久失去這項資格。尚未錨定的 NFT 仍保留唯一一次錨定機會，收藏者通常會關注這一點。',
            'Axiom Zero 會從錨定合約即時讀取狀態，將每枚代幣標為從未錨定或已錨定；每個系列內也可按該狀態篩選代幣。這樣一來，市場中的代幣說明便與應用程式展示的鏈上錨定記錄保持一致。',
          ],
        },
        {
          heading: '如何核實交易場所與地址',
          body: [
            '交易前，先在應用程式的合約頁面確認官方地址，再與市場中的系列地址或兌換平台上的代幣地址逐一比對。應用程式頁眉、頁腳與網站地圖均提供 Axiom Zero、Chaos Zero 和 Uniswap 的官方連結，因此始終可以循着官方導航抵達正確地址。',
            '請核對 CST 地址是否與公佈的代幣合約地址一致。判定結果的合約直接讀取 Arbitrum 上 Cosmic Signature 的週期數據。',
          ],
        },
      ],
    },
    // lexicon-allow-start: 保留明確的否認措辭。
    'not-a-lottery-not-an-investment': {
      cardTitle: '它不是什麼',
      cardDescription: '這套協議不是什麼，以及這項區別為何重要。',
      title: 'Cosmic Signature 是彩票、賭場或投資產品嗎？ · Cosmic Signature',
      description: 'Cosmic Signature 是程序化鏈上藝術協議，不是彩票、賭場、賭博產品或投資產品。',
      h1: 'Cosmic Signature 是彩票、賭場或投資產品嗎？',
      summary: 'Cosmic Signature 是程序化鏈上藝術協議。它不是彩票、賭場、賭博產品或投資產品。',
      sections: [
        {
          heading: '直接說明',
          body: [
            '參與者在演繹週期中落筆。週期收官後，協議會按既定軌道發放分配。這裏沒有莊家，沒有荷官，也沒有賭注。',
            'CST 在協議中體現參與和協調權重。它不代表股權、利潤分成、股息或投資合同。Cosmic Signature 不對代幣價格或未來市場走勢作任何陳述。',
          ],
        },
        {
          heading: '為何明確否認',
          body: [
            '本頁直接說明 Cosmic Signature 不屬於彩票、賭場、賭博或投資產品，避免讀者誤解協議性質。',
            '理解 Cosmic Signature，首先要看它是什麼：程序化鏈上藝術協議。參與者落筆，週期收官，確定性作品完成銘刻，分配按公開規則發放。',
          ],
        },
        {
          heading: '如何理解分配措辭',
          body: [
            '這裏所說的分配，是指週期收官後由協議按規則發放的資產，不代表利潤分成、股息權、股權或任何承諾的財務回報。參與前，請閱讀風險披露和服務條款。',
            '無需連接錢包，也能閱讀協議說明、服務條款和風險披露。',
          ],
        },
      ],
    },
    // lexicon-allow-end
  },
} satisfies LearnText;
