import { v4CycleIssuanceNote } from '@/content/chaos-zero/text.ko';
import { protocolFacts } from '@/content/protocol-facts';

import { formatCount } from '@/utils/format/numbers';

import type { LandingText } from './structure';

/** Korean landing copy, keyed by the skeleton in structure.ts. */
export const landingTextKo = {
  meta: {
    title: 'Cosmic Signature: Arbitrum 위의 절차적 온체인 아트 프로토콜',
    description:
      'Cosmic Signature는 Arbitrum 기반의 절차적 온체인 아트 프로토콜입니다. 제스처가 마감 시각을 어떻게 연장하는지 알아보고 명예의 전당에서 사이클별 ETH, CST, NFT 배분 내역을 확인해 주세요.',
    keywords: [
      'Cosmic Signature',
      '절차적 아트 프로토콜',
      '온체인 아트',
      'Arbitrum',
      '삼체 문제',
      '제너러티브 아트',
      '공공재',
      'Protocol Guild',
      'CC0',
    ],
  },

  hero: {
    eyebrow: '절차적 온체인 아트 프로토콜 · Arbitrum',
    headlineLead: '하나의 궤도,',
    headlineAccent: '세 가지 시선',
    subhead:
      '각 Cosmic Signature NFT는 Arbitrum에 기록된 시드에서 시작합니다. 시선을 바꿔 같은 세 천체의 움직임을 따라가 보세요.',
    artCtaLabel: '제작 과정 보기',
    art: {
      viewAriaLabel: '앱에서 Cosmic Signature {tokenLabel} 보기',
      artworkAlt: 'Cosmic Signature {tokenLabel}: 결정론적 삼체 제너러티브 아트 작품',
      galleryCta: '전체 갤러리 둘러보기',
    },
  },

  hall: {
    introduction:
      'ETH 또는 CST로 제스처를 남기면 마지막 서명자가 되고 마감 시각이 늘어납니다. 시계가 0이 될 때까지 자리를 지키면 사이클을 먼저 마감하고 ETH, CST와 하나뿐인 아트 NFT를 받을 수 있습니다.',
    cycleLink: '사이클 작동 원리',
    heading: '명예의 전당',
    description:
      '제스처 한 번으로 마지막 서명자 자리를 가장 오래 지킨 참여자가 수호 챔피언입니다. 수호 챔피언 자리를 연속으로 가장 오래 지킨 참여자가 시간의 전사입니다.',
    note: '제스처 비용과 수수료를 빼기 전의 직접 배분 합계입니다. 참여 CST와 앵커링 지급은 제외합니다. 참여해도 배분이 보장되지는 않습니다.',
  },

  cycle: {
    eyebrow: '사이클',
    heading: '얼마나 오래 선두를 지킬 수 있을까요?',
    steps: {
      gesture: {
        title: '제스처 남기기',
        body: 'ETH 또는 CST로 제스처를 남기면 마지막 서명자가 됩니다. 모든 제스처는 온체인에 기록되고 사이클의 별빛 선정 자격이 됩니다.',
      },
      extend: {
        title: '마감 시각 연장',
        body: '제스처마다 사이클 마감 시각이 늘어나므로, 참여가 이어지는 동안 사이클도 계속됩니다.',
      },
      finalize: {
        title: '마감과 배분',
        body: '시계가 0이 되면 마지막 서명자가 먼저 사이클을 마감할 수 있습니다. 마감하면 새 시그니처가 각인되고 사이클 준비금이 아래의 배분 경로로 배분됩니다.',
      },
    },
    gestureCtaLabel: '제스처 남기기',
    guideCtaLabel: '단계별 작동 원리',
  },

  art: {
    eyebrow: '아트',
    heading: '30초에 담은 100만 단계',
    description:
      'NFT 시드는 온체인에 저장되고 이미지와 영상은 오프체인에서 생성됩니다. 재현하려면 같은 시드, 해당 렌더러 버전과 설정, 호환되는 도구가 필요합니다. 시드만 같다고 서로 다른 버전의 결과가 동일하다는 보장은 없습니다.',
    playbackHint:
      '선택한 시그니처의 빛 애니메이션을 재생해 보세요. 원하는 순간에 멈추면 세 궤적이 한 장의 그림을 이루는 과정을 볼 수 있습니다.',
    showcase: {
      viewAriaLabel: 'Cosmic Signature {tokenLabel} 보기',
      artworkAlt: 'Cosmic Signature 작품 {tokenLabel}',
    },
    stageLabel: '단계',
    stages: {
      seed: {
        title: '시드',
        body: '이미지 아래의 짧은 코드는 Arbitrum에 기록된 32바이트 시드의 일부입니다. 작품을 재현하려면 전체 시드, 같은 버전의 렌더러와 설정, 호환되는 소프트웨어가 필요합니다.',
      },
      simulation: {
        title: '시뮬레이션',
        body: '천체 하나가 나머지 두 천체의 중력에 이끌려 방향을 바꿉니다. 렌더러는 초기 조건 10만 가지를 시험합니다. 4차 요시다 심플렉틱 적분기로 각 조건에서 100만 단계의 움직임을 계산합니다.',
      },
      selection: {
        title: '선별',
        body: '어떤 궤도가 작품이 될까요? 렌더러는 여러 운동 특성에 따라 궤도별 순위를 매깁니다. Borda 방식으로 순위를 종합한 뒤 최종 후보가 이미지로 어떻게 보이는지 확인합니다.',
      },
      camera: {
        title: '카메라',
        body: '두 궤적이 교차하는 곳에서 깊이가 드러납니다. 카메라가 타원을 따라 천천히 움직이면 앞쪽 궤적이 뒤쪽 궤적에 비해 움직여 보입니다. 이 시차가 화면에 깊이감을 더합니다.',
      },
      color: {
        title: '색',
        body: '세 궤적의 색이 어떻게 어우러지는지 살펴볼 수 있습니다. 렌더러는 연속적인 OKLCh 팔레트에서 색상과 명도, 채도를 조정합니다. 세 가지 색은 서로 비슷할 수도 있고 뚜렷한 대비를 이룰 수도 있습니다.',
      },
      'spectral-render': {
        title: '스펙트럼 렌더',
        body: '가는 선이 점차 넓은 띠로 변합니다. 선의 굵기는 천체의 속도에 따라 달라집니다. 렌더러는 380~700나노미터의 빛을 64개 파장 구간으로 나눠 합성하고 심도를 조절합니다.',
      },
      signature: {
        title: '시그니처',
        body: '은은한 빛이 밝은 궤적을 감쌉니다. 렌더러는 명암의 균형을 맞추고 빛 번짐을 더한 뒤 색을 보정합니다. 정지 이미지와 애니메이션은 같은 움직임에서 나옵니다.',
      },
    },
    facts: {
      imprinted: { label: '지금까지 각인' },
      resolution: { label: '원본 해상도' },
      animation: { label: '애니메이션', value: '30초 · 60fps' },
      license: { label: '라이선스' },
    },
  },

  tracks: {
    eyebrow: '배분 경로',
    heading: '모든 사이클 준비금은 규칙에 따라 배분됩니다.',
    description: `모든 배분 경로가 활성화되면 수령자에게 Cosmic Signature NFT ${protocolFacts.typicalNftsPerCycle}개와 고정 배분 CST ${formatCount(protocolFacts.typicalCstImprintsPerCycle, 'ko')}개가 배분됩니다. 시그니처 배분 수령자는 NFT ${protocolFacts.mainPrizeNftsPerCycle}개에 대해 CST ${formatCount(protocolFacts.specialAllocationCst, 'ko')}개를 합계로 한 번 받습니다. 시간의 전사, 수호 챔피언, 마지막 CST 서명자는 각각 NFT 1개와 해당 CST를 받으며, 두 NFT 선정 경로가 나머지를 더합니다. CST 제스처나 앵커링된 Random Walk NFT가 없으면 해당 경로는 생략합니다. 참여 CST는 별도입니다.${v4CycleIssuanceNote}`,
    ethLabel: '각 사이클 준비금의 ETH',
    fixedLabel: '사이클마다 배분되는 CST와 NFT',
    fixedEach: `수령자마다 ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST와 Cosmic Signature NFT 1개를 받습니다.`,
    recipients: { other: '수령자 {count}명' },
    items: {
      'signature-allocation': {
        title: '시그니처 배분',
        body: '사이클을 마감한 사람이 ETH와 연속된 ID의 Cosmic Signature NFT 3개, 총 1,000 CST를 받습니다. 우선 마감 구간에는 마지막 서명자만 마감할 수 있습니다.',
      },
      'compounding-reserve': {
        percent: '약 50%',
        title: '누적 준비금',
        body: 'ETH의 약 절반이 다음 사이클로 이어집니다. 정수 처리, 생략된 경로, 실패한 전송으로 더 많은 ETH가 남을 수 있습니다. 다음 사이클의 시작 준비금이 더 커진다는 보장은 없습니다.',
      },
      'chrono-warrior': {
        title: '시간의 전사 배분',
        body: `수호 챔피언 자리를 가장 오랫동안 연속으로 지킨 참여자에게. ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST와 Cosmic Signature NFT 1개가 포함됩니다.`,
      },
      'public-goods': {
        title: '공공재 배분',
        body: '해당 몫은 공공재 금고로 전달됩니다. 누구나 별도 트랜잭션으로 잔액을 현재 수령처인 Protocol Guild에 보낼 수 있습니다.',
      },
      'anchor-distribution': {
        title: '앵커링 지급',
        body: '이 사이클 동안 프로토콜에 앵커링된 Cosmic Signature NFT마다 같은 금액이 지급됩니다.',
      },
      'eth-stellar-selection': {
        title: 'ETH 별빛 선정',
        body: `가중치를 적용한 ${protocolFacts.ethStellarSelectionRecipients}건의 선정이 ETH 몫을 나눕니다. 제스처 당시의 ETH 기본 비용을 가중치로 선정하며, 비용 감소와 늦은 할증은 제외합니다. 같은 주소가 여러 번 선정될 수 있습니다.`,
      },
      'participant-nft-stellar-selection': {
        title: '참여자 대상 NFT 별빛 선정',
        body: '제스처 당시의 ETH 기본 비용을 가중치로 선정하며, 비용 감소와 늦은 할증은 제외합니다. 같은 주소가 여러 번 선정될 수 있습니다.',
      },
      'anchored-nft-stellar-selection': {
        title: '앵커링 NFT 별빛 선정',
        body: 'Random Walk NFT 앵커링 보유자 가운데 무작위로 선정됩니다.',
      },
      'endurance-champion': {
        title: '수호 챔피언 배분',
        body: '제스처 한 번으로 마지막 서명자 자리를 가장 오래 지킨 참여자입니다.',
      },
      'final-cst-gesture': {
        title: '마지막 CST 서명자 배분',
        body: '사이클에서 마지막으로 CST 제스처를 남긴 참여자입니다.',
      },
    },
  },

  anchoring: {
    eyebrow: '앵커링',
    heading: 'Cosmic Signature NFT를 프로토콜에 앵커링합니다.',
    body: `Cosmic Signature NFT를 앵커링하면 사이클마다 ${protocolFacts.anchorDistributionPercentage}% 앵커링 지급을 비례하여 나누어 받으며, 그 몫은 앵커링을 해제할 때 지급됩니다. 앵커링 해제는 언제든 할 수 있지만 각 NFT는 한 번만 앵커링할 수 있습니다.`,
    bullets: [
      '사이클마다 쌓인 ETH는 앵커링 해제 시 회수',
      '잠금 기간과 페널티 없음. 해제한 NFT는 다시 앵커링할 수 없음',
      '자매 컬렉션인 Random Walk NFT도 앵커링 가능',
      `앵커링된 Random Walk NFT는 앵커링 NFT 별빛 선정 대상: ${formatCount(protocolFacts.specialAllocationCst, 'ko')} CST와 Cosmic Signature NFT, ETH는 없음`,
    ],
    ctaLabel: '앱에서 앵커링하기',
  },

  publicGoods: {
    eyebrow: '공공재',
    heading: '모든 사이클이 이더리움 핵심 기여자를 지원합니다.',
    body: '마감 시 프로토콜은 사이클 준비금의 설정된 몫을 공공재 금고로 보내려고 시도합니다. 이후 누구나 별도 트랜잭션으로 금고 잔액을 현재 공공재 수령처인 Protocol Guild에 전달할 수 있습니다. 소유자는 수령처를 바꿀 수 있습니다. 프로토콜에서 금고로 보내는 작업이 실패하면 마감을 취소하지 않고 해당 몫이 준비금에 남을 수 있습니다.',
    disclaimerHeading: '면책 고지',
    // lexicon-allow-start: explicit legal denial of charitable-tax-treatment framing.
    disclaimer:
      '이는 공공재 주소(현재 Protocol Guild)로 ETH를 전달하는 것입니다. 미국 세법상의 자선 기부가 아니며, Cosmic Signature는 그 세무상 취급에 관해 어떤 진술도 하지 않습니다.',
    // lexicon-allow-end
    card: {
      label: '사이클 배분',
      description:
        '해당 몫은 공공재 금고로 전달됩니다. 누구나 별도 트랜잭션으로 잔액을 현재 수령처인 Protocol Guild에 보낼 수 있습니다.',
      tableRows: {
        contributors: { label: 'Protocol Guild 기여자' },
        enforcement: { label: '집행', value: '온체인' },
        recipient: { label: '수령자' },
      },
    },
    ctaLabel: 'Protocol Guild 알아보기',
  },

  council: {
    eyebrow: '우주 평의회',
    heading: '프로토콜 조율, 온체인에서.',
    body: 'CST 보유자는 온체인에서 프로토콜을 조율합니다. 가중치를 위임하고, 조율 제안을 제출하고, 찬성 또는 반대를 표현합니다.',
    columns: {
      proposal: {
        title: '조율 제안',
        body: `위임된 가중치가 ${protocolFacts.councilProposalThresholdCst} CST 이상인 주소는 누구나 제안을 제출할 수 있습니다. 조율 지연은 ${protocolFacts.councilVotingDelayDays}일, 조율 기간은 ${protocolFacts.councilVotingPeriodWeeks}주입니다.`,
      },
      weight: {
        title: '조율 가중치',
        body: '위임된 CST 하나가 가중치 한 단위입니다. 의사 표현은 암호학적 서명이며, 주식이나 지분 증서가 아닙니다.',
      },
      quorum: {
        title: '조율 정족수',
        body: `찬성이 반대를 넘고, 찬성과 기권 가중치의 합이 CST 총 공급량의 ${protocolFacts.councilQuorumPercent}%에 이르면 제안이 통과됩니다. 반대 가중치는 정족수에 포함되지 않습니다.`,
      },
    },
  },

  verifiability: {
    eyebrow: '검증 가능성',
    heading: '열려 있고, 검증되었고, 재현 가능합니다.',
    body: 'NFT 시드는 온체인에 저장되고 이미지와 영상은 오프체인에서 생성됩니다. 재현하려면 같은 시드, 해당 렌더러 버전과 설정, 호환되는 도구가 필요합니다. 시드만 같다고 서로 다른 버전의 결과가 동일하다는 보장은 없습니다.',
    pillars: {
      cc0: {
        title: 'CC0 1.0',
        body: 'Cosmic Signature 저장소들의 프로젝트 소유 자료(컨트랙트, 셰이더, 렌더링 파이프라인)는 CC0 1.0으로 공개되며 어떤 권리도 유보하지 않습니다. 제3자 의존성, 글꼴, 에셋은 각자의 라이선스를 유지합니다.',
      },
      verification: {
        title: '검증 현황',
        body: '앱은 공개 컨트랙트 주소, 소스 코드 자료, 검증 맥락, 보안 감사 및 보고서 현황을 연결하여, 누구나 공개된 내용을 살펴볼 수 있게 합니다.',
      },
      reproducible: {
        title: '재현 가능한 아트',
        body: '저장소에는 수동으로 실행하는 이미지 재현 확인 절차가 있습니다. 현재 지속적 통합 과정은 생성된 프레임의 해시를 비교하지 않습니다.',
      },
    },
    evidenceLabel: '직접 확인하기',
  },

  faq: {
    eyebrow: '자주 묻는 질문',
    heading: '분명하게 답해야 할 질문.',
    moreLabel: '자주 묻는 질문에서 더 보기',
    items: [
      {
        question: '참여자로서 실제로 무엇을 하나요?',
        answer:
          '제스처를 남기면 작품에 한 획을 더하고 해당 사이클의 ‘마지막 서명자’가 됩니다. V3에서는 새 제스처가 기록되면 그 직전까지 마지막 서명자였던 참여자에게 두 제스처 사이의 시간에 비례해 참여 CST 전액이 각인됩니다. 같은 주소에서 연이어 제스처를 남기면 그 주소가 받습니다. 사이클의 첫 제스처에서는 참여 CST가 각인되지 않으며, 마감할 때도 최종 제스처 이후의 시간에 대한 참여 CST는 지급되지 않습니다.',
      },
      {
        question: '작품은 어떤 기술로 만들어지나요?',
        answer:
          'NFT 시드는 온체인에 저장되고 이미지와 영상은 오프체인에서 생성됩니다. 재현하려면 같은 시드, 해당 렌더러 버전과 설정, 호환되는 도구가 필요합니다. 시드만 같다고 서로 다른 버전의 결과가 동일하다는 보장은 없습니다.',
      },
      {
        question: '다음 사이클은 언제 열립니까?',
        answer: `현재 설정에서는 이전 사이클의 마감 트랜잭션이 성공한 뒤 ${protocolFacts.currentNextCycleDelayDays}일이 지나면 다음 사이클이 열립니다. 컨트랙트 소유자는 이 기간을 조정할 수 있습니다. 대기 중에도 이전 배분은 회수할 수 있습니다. 사이클이 열리면 누구나 첫 ETH 제스처를 남길 수 있으며 이때 마감 카운트다운이 시작됩니다.`,
      },
      {
        question: 'ETH 배분은 어디에서 나오나요?',
        answer:
          '참여자가 제스처를 남길수록 커지는 사이클 준비금에서 나옵니다. 사이클이 마감되면 약 절반은 다음 사이클의 누적 준비금으로 이월되고, 나머지는 온체인 매개변수에 따라 배분 경로(시그니처 배분, 시간의 전사, 앵커링 지급, 별빛 선정, 공공재)로 배분됩니다.',
      },
      // lexicon-allow-start: explicit denial of charitable-tax-treatment framing.
      {
        question: '공공재란 정확히 무엇인가요?',
        answer: `마감 시 프로토콜은 사이클 준비금의 ${protocolFacts.publicGoodsPercentage}%를 공공재 금고로 보내려고 시도합니다. 이후 누구나 별도 트랜잭션으로 금고 잔액을 현재 공공재 수령처인 Protocol Guild에 전달할 수 있습니다. 소유자는 수령처를 바꿀 수 있습니다. 프로토콜에서 금고로 보내는 작업이 실패하면 마감을 취소하지 않고 해당 몫이 준비금에 남을 수 있습니다.`,
      },
      // lexicon-allow-end
      // lexicon-allow-start: explicit denial of lottery, casino, gambling, house, dealer, and bet categories.
      {
        question: '이것은 복권이나 카지노, 도박 상품인가요?',
        answer:
          '아닙니다. Cosmic Signature는 절차적 온체인 아트 프로토콜입니다. 참여자는 퍼포먼스 사이클 동안 제스처를 남기고, 사이클이 마감되면 프로토콜은 정해진 배분 경로에 따라 배분을 실행합니다. 하우스도, 딜러도, 베팅도 없습니다. 배분은 끈기, 타이밍, 참여를 인정합니다. 유일하게 무작위성이 있는 배분 경로인 별빛 선정은 프로토콜 수준의 절차적 배분입니다.',
      },
      // lexicon-allow-end
      // lexicon-allow-start: explicit investment and securities denial.
      {
        question: '이 중에 투자에 해당하는 것이 있나요?',
        answer:
          '없습니다. CST 토큰은 프로토콜 안에서 참여와 조율 가중치를 표현하며, 지분, 이익 공유, 배당, 투자 계약이 아닙니다. 참여자의 제스처에서 나온 ETH를 받는 팀 지갑은 없습니다. Cosmic Signature는 토큰 가격이나 향후 움직임에 관해 어떤 진술도 하지 않으며, 투자로서 참여를 권유하지 않습니다.',
      },
      // lexicon-allow-end
      {
        question: '참여 CST의 양은 왜 달라지나요?',
        answer:
          'V3에서는 새 제스처가 기록되면 그 직전까지 마지막 서명자였던 참여자에게 두 제스처 사이의 시간에 비례해 참여 CST 전액이 각인됩니다. 같은 주소에서 연이어 제스처를 남기면 그 주소가 받습니다. 사이클의 첫 제스처에서는 참여 CST가 각인되지 않으며, 마감할 때도 최종 제스처 이후의 시간에 대한 참여 CST는 지급되지 않습니다.',
      },
      {
        question: 'ETH 제스처와 CST 제스처는 CST 보정 구간에 어떤 영향을 주나요?',
        answer:
          'V3는 CST 비용의 하락 속도를 저장하며 구간 길이는 속도와 상한에서 계산합니다. ETH 제스처는 rate + floor(rate / 100)으로 속도 증가를 시도하고, CST 제스처는 rate - floor(rate / 101)로 속도를 줄입니다. 최소 구간 조건을 어기면 ETH의 속도 증가는 적용하지 않습니다. CST 제스처는 할증 전 기본 비용의 두 배, 설정된 최소값, 새 속도에 180초를 곱한 값 가운데 가장 큰 값으로 상한을 다시 설정합니다. 다음 제스처를 즉시 남기는 것은 가능합니다.',
      },
      {
        question: '포크해도 되나요?',
        answer:
          '됩니다. 프로젝트 소유의 컨트랙트, 셰이더, 렌더러, 홍보 페이지, 문서는 CC0 1.0으로 공개되며 어떤 권리도 유보하지 않습니다. 제3자 의존성, 글꼴, 에셋은 각자의 라이선스를 유지합니다. THIRD_PARTY_NOTICES.md를 참고해 주세요.',
      },
    ],
  },
  closing: {
    eyebrow: '컬렉션',
    heading: '사이클마다 컬렉션이 늘어납니다.',
    body: '진행 중인 사이클을 지켜보거나, 제스처를 남기거나, 지금까지 각인된 모든 시그니처를 둘러볼 수 있습니다.',
  },
} satisfies LandingText;
