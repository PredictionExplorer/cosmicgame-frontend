import { protocolFacts } from '@/content/protocol-facts';

import { formatCount } from '@/utils/format/numbers';

import type { HowItWorksText } from './structure';

/** 한국어 작동 원리 copy, keyed by the skeleton in structure.ts. */
export const howItWorksTextKo = {
  metadata: {
    title: 'Cosmic Signature 작동 원리 | 퍼포먼스 사이클, 제스처, NFT',
    description:
      'Cosmic Signature 퍼포먼스 사이클이 보정 구간에서 제스처를 거쳐 최종 배분까지 어떻게 펼쳐지는지 알아봅니다.',
  },
  jsonLd: {
    name: 'Cosmic Signature 작동 원리',
    description:
      'Cosmic Signature 퍼포먼스 사이클이 보정 구간에서 제스처를 거쳐 최종 배분까지 어떻게 펼쳐지는지 알아봅니다.',
  },
  breadcrumbs: {
    homeLabel: '홈',
    pageLabel: '작동 원리',
  },
  hero: {
    heading: 'Cosmic Signature 작동 원리',
    paragraph:
      '참여자는 퍼포먼스 사이클 동안 제스처를 남기고, 제스처 하나하나가 사이클의 시그니처를 빚어냅니다. 가장 최근에 제스처를 남긴 사람을 ‘마지막 서명자’라고 합니다. 마감 시각이 되면 마지막 서명자가 먼저 사이클을 마감할 수 있고, 배분은 시그니처 배분, 앵커링 지급, Protocol Guild를 비롯한 정해진 경로로 이루어집니다.',
    primaryCtaLabel: '제스처 남기기',
    secondaryCtaLabel: '현재 사이클 보기',
  },
  rewardBreakdown: {
    heading: '제스처가 이어 주는 배분',
    subhead: '제스처는 각각 해당 사이클의 여러 배분 경로에 반영됩니다.',
    items: [
      {
        title: '동적 참여 CST',
        description:
          'V3에서는 새 제스처가 기록되면 그 직전까지 마지막 서명자였던 참여자에게 두 제스처 사이의 시간에 비례해 참여 CST 전액이 각인됩니다. 같은 주소에서 연이어 제스처를 남기면 그 주소가 받습니다. 사이클의 첫 제스처에서는 참여 CST가 각인되지 않으며, 마감할 때도 최종 제스처 이후의 시간에 대한 참여 CST는 지급되지 않습니다.',
      },
      {
        title: '별빛 선정 자격',
        description:
          '제스처 당시의 ETH 기본 비용을 가중치로 선정하며, 비용 감소와 늦은 할증은 제외합니다. 같은 주소가 여러 번 선정될 수 있습니다.',
      },
      {
        title: 'Cosmic Signature NFT 선정',
        description:
          '제스처 당시의 ETH 기본 비용을 가중치로 선정하며, 비용 감소와 늦은 할증은 제외합니다. 같은 주소가 여러 번 선정될 수 있습니다.',
      },
      {
        title: '시그니처 배분',
        description: `마감을 성공적으로 실행한 주소는 사이클 준비금의 ${protocolFacts.mainEthPercentage}%, 총 ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST, 연속 ID의 Cosmic Signature NFT ${protocolFacts.mainPrizeNftsPerCycle}개를 받습니다. 마감 시각부터 ${protocolFacts.finalGestureExclusivityHours}시간 동안은 마지막 서명자만 사이클을 마감할 수 있습니다. 이후에는 누구나 마감하고 시그니처 배분을 받을 수 있습니다.`,
      },
    ],
  },
  costs: {
    heading: '제스처에 드는 비용',
    subhead: 'ETH나 CST로 제스처 비용을 내기 전에 아래 내용을 확인해 주세요.',
    items: [
      {
        title: '낸 비용은 돌아오지 않습니다',
        body: '제스처에 낸 ETH는 사이클 준비금에 더해지고, 낸 CST는 소각됩니다. 뒤이어 다른 사람이 제스처를 남겨도 어느 쪽도 돌아오지 않습니다.',
      },
      {
        title: 'ETH 비용은 제스처마다 오릅니다',
        body: `ETH 제스처마다 정수 처리한 ${protocolFacts.ethGestureCostStepUpPercent}%와 1 wei를 다음 ETH 기본 비용에 더합니다. 늦은 할증과 남겨진 초과 납부액은 이 기본 비용에 포함하지 않습니다. ETH와 CST의 기본 비용은 별도 규칙을 따릅니다. 사이클이 열릴 때 ETH 비용은 보정 구간에서 내려가고, ETH 제스처마다 다음 기본 비용이 올라갑니다. CST 비용은 온체인에 저장된 속도로 내려갑니다. 마감이 가까우면 두 비용 모두 늦은 제스처 할증이 붙지만, 이 할증은 다음 기본 비용이나 별빛 선정 가중치를 높이지 않습니다.`,
      },
      {
        title: '가스 비용은 따로 듭니다',
        body: '제스처는 Arbitrum 트랜잭션이므로 네트워크 수수료도 ETH로 냅니다. 금액은 확인하기 전에 지갑에 표시됩니다.',
      },
    ],
    note: '잃어도 괜찮은 자금으로만 제스처를 남겨 주세요.',
    riskLinkLabel: '위험 고지 읽기',
  },
  gameCycle: {
    heading: '퍼포먼스 사이클의 흐름',
    subhead: '모든 사이클은 시작부터 마감까지 이 순서를 따릅니다.',
    legend: {
      gestures: '제스처',
      finalization: '마감',
      exclusiveWindow: `마지막 서명자만 마감할 수 있는 ${protocolFacts.finalGestureExclusivityHours}시간`,
      allocations: '배분 경로',
    },
    phases: [
      {
        label: '사이클 시작',
        description:
          '사이클의 첫 제스처는 ETH여야 하며 마감 시계를 시작합니다. 이후 제스처는 시간이 지난 뒤에도 저장된 마감 시각에 현재 시간 증가량을 더합니다. 현재 시각에서 시계를 다시 시작하지 않습니다. 마감이 성공적으로 실행될 때까지 제스처가 가능합니다.',
      },
      {
        label: '참여자의 제스처',
        description:
          'V3는 CST 비용의 하락 속도를 저장하며 구간 길이는 속도와 상한에서 계산합니다. ETH 제스처는 rate + floor(rate / 100)으로 속도 증가를 시도하고, CST 제스처는 rate - floor(rate / 101)로 속도를 줄입니다. 최소 구간 조건을 어기면 ETH의 속도 증가는 적용하지 않습니다. CST 제스처는 할증 전 기본 비용의 두 배, 설정된 최소값, 새 속도에 180초를 곱한 값 가운데 가장 큰 값으로 상한을 다시 설정합니다. 다음 제스처를 즉시 남기는 것은 가능합니다.',
      },
      {
        label: '사이클 마감 시각 도달',
        description: `카운트다운이 0에 이르면 ${protocolFacts.finalGestureExclusivityHours}시간 동안은 마지막 서명자만 사이클을 마감할 수 있습니다. 그 뒤에는 누구나 마감할 수 있고, 마감한 사람이 시그니처 배분을 받습니다. 마감 전까지는 새 제스처를 남길 수 있습니다. 새 제스처가 들어오면 마감 시각이 연장되고, 제스처를 남긴 참여자가 마지막 서명자가 됩니다.`,
      },
      {
        label: '사이클 마감',
        description: `마감을 성공적으로 실행한 주소는 사이클 준비금의 ${protocolFacts.mainEthPercentage}%, 총 ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST, 연속 ID의 Cosmic Signature NFT ${protocolFacts.mainPrizeNftsPerCycle}개를 받습니다. 마감 시각부터 ${protocolFacts.finalGestureExclusivityHours}시간 동안은 마지막 서명자만 사이클을 마감할 수 있습니다. 이후에는 누구나 마감하고 시그니처 배분을 받을 수 있습니다.`,
      },
      {
        label: '별빛 선정',
        description: `마감 시 가중치가 적용된 ${protocolFacts.ethStellarSelectionRecipients}건이 준비금 ETH의 ${protocolFacts.stellarSelectionEthPercentage}%를 나눕니다. 별도로 참여자 NFT 선정 ${protocolFacts.nftStellarSelectionRecipients}건과 활성 Random Walk NFT 앵커링 선정 최대 ${protocolFacts.anchoredRwlkNftSelectionRecipients}건이 NFT와 CST를 받습니다. 참여자 ETH 별빛 선정과 NFT 별빛 선정 모두 제스처별 가중치를 사용합니다. 가중치는 해당 시점의 ETH 기본 비용이며, Random Walk NFT 비용 감소와 늦은 제스처 할증은 제외합니다. CST 제스처에도 같은 시점의 ETH 기본 비용을 적용합니다. 복원 선정이므로 같은 주소가 여러 번 선정될 수 있습니다. 앵커링 NFT 별빛 선정은 활성 Random Walk NFT를 별도로 대상으로 합니다.`,
      },
      {
        label: '사이클 사이의 대기 기간',
        description: `사이클 준비금의 약 ${protocolFacts.compoundingReservePercentage}%가 다음 사이클로 넘어갑니다. 정수 처리와 전송 조건에 따라 금액은 달라집니다. 현재 설정에서는 마감 트랜잭션 성공 후 ${protocolFacts.currentNextCycleDelayDays}일 동안 제스처를 남길 수 없지만 이전 배분은 회수할 수 있습니다. 컨트랙트 소유자는 이 기간을 조정할 수 있습니다. 다음 사이클이 열리면 누구나 첫 ETH 제스처로 마감 카운트다운을 시작할 수 있습니다.`,
      },
    ],
  },
  payoff: {
    heading: '모든 사이클은 시그니처로 마무리됩니다',
    body: `마감을 성공적으로 실행한 주소는 사이클 준비금의 ${protocolFacts.mainEthPercentage}%, 총 ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST, 연속 ID의 Cosmic Signature NFT ${protocolFacts.mainPrizeNftsPerCycle}개를 받습니다. 마감 시각부터 ${protocolFacts.finalGestureExclusivityHours}시간 동안은 마지막 서명자만 사이클을 마감할 수 있습니다. 이후에는 누구나 마감하고 시그니처 배분을 받을 수 있습니다.`,
    linkLabel: '이 시그니처 보기',
  },
  stepByStep: {
    heading: '시작하기',
    subhead: '지갑 연결부터 첫 제스처까지 세 단계',
    stepLabel: '{n}단계',
    steps: [
      {
        title: '지갑 연결',
        highlights: [
          '페이지 오른쪽 위의 연결 버튼을 누릅니다.',
          'MetaMask처럼 Arbitrum을 지원하는 지갑을 사용합니다. Arbitrum은 이더리움의 레이어 2로, 수수료가 낮고 트랜잭션이 빠릅니다.',
          '지갑이 요청하면 네트워크를 Arbitrum으로 전환하고 연결을 승인합니다.',
          '연결되면 지갑 주소가 헤더에 표시됩니다.',
        ],
      },
      {
        title: '제스처 비용 확인',
        highlights: [
          '제스처를 남기기 전에 현재 ETH 또는 CST 제스처 비용을 확인합니다.',
          '최소 참여 CST는 다음 제스처가 기록될 때 마지막 서명자에게 각인할 수량의 하한입니다. 제스처를 남긴 사람에게 지급할 수량을 보장하지 않습니다. 두 주소가 같으면 제출자가 직접 받습니다. 0은 이 제한을 해제하며, 사이클의 첫 ETH 제스처는 이 검사를 건너뜁니다. 최대 비용과 네트워크 수수료는 별도 조건입니다.',
          '제스처 비용과 네트워크 수수료로 쓸 약간의 ETH가 지갑에 있는지 확인합니다. 수수료는 확인하기 전에 지갑에 표시됩니다.',
        ],
      },
      {
        title: '제스처 남기기',
        highlights: [
          `ETH 또는 CST를 선택합니다. ETH 제스처에는 Random Walk NFT를 첨부해 ETH 제스처 비용을 ${protocolFacts.randomWalkDiscountPercentage}% 할인받을 수 있으며, NFT 하나당 한 번만 쓸 수 있습니다.`,
          '방식과 비용이 표시된 제스처 버튼(예: ‘ETH로 제스처 남기기’)을 누르고 지갑에서 트랜잭션을 확인합니다.',
        ],
      },
    ],
    fundingText: 'Arbitrum에 ETH가 아직 없나요?',
    fundingLinkLabel: 'Arbitrum 네트워크에서 ETH를 준비하는 방법',
  },
  proTips: {
    heading: '알아 두면 좋은 점',
    subhead: '놓치기 쉬운 세부 사항입니다.',
    tips: [
      {
        title: '두 보정 구간',
        body: 'V3는 CST 비용의 하락 속도를 저장하며 구간 길이는 속도와 상한에서 계산합니다. ETH 제스처는 rate + floor(rate / 100)으로 속도 증가를 시도하고, CST 제스처는 rate - floor(rate / 101)로 속도를 줄입니다. 최소 구간 조건을 어기면 ETH의 속도 증가는 적용하지 않습니다. CST 제스처는 할증 전 기본 비용의 두 배, 설정된 최소값, 새 속도에 180초를 곱한 값 가운데 가장 큰 값으로 상한을 다시 설정합니다. 다음 제스처를 즉시 남기는 것은 가능합니다.',
      },
      {
        title: 'Random Walk NFT는 한 번만',
        body: `Random Walk NFT 하나는 ETH 제스처 한 번의 비용을 ${protocolFacts.randomWalkDiscountPercentage}% 낮추며, 그 뒤에는 다른 제스처에 쓸 수 없습니다. 사용과 앵커링은 서로 별개입니다.`,
      },
      {
        title: '전용 지갑 사용하기',
        body: '전용 지갑은 프로토콜 활동을 주요 보유 자산과 분리합니다. 검토와 검증 현황은 보안 감사 페이지에서 확인할 수 있습니다.',
      },
    ],
  },
  callToAction: {
    heading: '첫 제스처를 남길 준비가 되었나요?',
    body: 'V3에서는 새 제스처가 기록되면 그 직전까지 마지막 서명자였던 참여자에게 두 제스처 사이의 시간에 비례해 참여 CST 전액이 각인됩니다. 같은 주소에서 연이어 제스처를 남기면 그 주소가 받습니다. 사이클의 첫 제스처에서는 참여 CST가 각인되지 않으며, 마감할 때도 최종 제스처 이후의 시간에 대한 참여 CST는 지급되지 않습니다.',
    primaryCtaLabel: '제스처 남기기',
    faqCtaLabel: '자주 묻는 질문 보기',
    discordCtaLabel: 'Discord',
    twitterCtaLabel: 'X (Twitter)',
  },
} satisfies HowItWorksText;
