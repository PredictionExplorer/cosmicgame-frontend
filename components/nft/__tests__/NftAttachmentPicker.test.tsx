import { useState } from 'react';
import userEvent from '@testing-library/user-event';

import { useWalletNftCollections, useWalletNfts } from '@/hooks/useWalletNfts';
import { WALLET_NFT_COLLECTIONS } from '@/config/walletNftCollections';

import { checkA11y, fireEvent, render, screen } from '@/test-utils';

import { NftAttachmentPicker, NftShortcut } from '../NftAttachmentPicker';

jest.mock('@/config/networks', () => ({
  ...jest.requireActual('@/config/networks'),
  networkConfig: {
    ...jest.requireActual('@/config/networks').networkConfig,
    chainId: 42161,
    chainName: 'Arbitrum One',
  },
}));
jest.mock('@/hooks/useWalletNfts', () => ({
  useWalletNfts: jest.fn(),
  useWalletNftCollections: jest.fn(),
}));
jest.mock('@/hooks/useApiQuery', () => ({
  useCSTList: () => ({ data: [{ TokenId: 0, Seed: 'abcd' }] }),
  useCSTInfo: () => ({ data: undefined, isLoading: false }),
}));
const cosmic = {
  address: '0xcccccccccccccccccccccccccccccccccccccccc',
  name: 'Cosmic Signature',
  kind: 'cosmic',
} as const;
const walk = {
  address: '0xdddddddddddddddddddddddddddddddddddddddd',
  name: 'Random Walk',
  kind: 'randomWalk',
} as const;

const { address, name } = WALLET_NFT_COLLECTIONS[0];
const account = '0x1111111111111111111111111111111111111111';
const t = 'home.form.advanced.picker.';
const useItems = jest.mocked(useWalletNfts);
const page = {
  items: [{ address, name, tokenId: '0' }],
  isLoading: false,
  isError: false,
  partial: false,
  hasMore: true,
  loadMore: jest.fn(),
  isLoadingMore: false,
  retry: jest.fn(),
};

function Picker() {
  const [nftDonateAddress, setNftDonateAddress] = useState('');
  const [nftId, setNftId] = useState('');
  const [contributionType, setContributionType] = useState('NFT');
  const form = {
    nftDonateAddress,
    setNftDonateAddress,
    nftId,
    setNftId,
    contributionType,
    setContributionType,
  };
  return contributionType === 'NFT' ? (
    <NftAttachmentPicker form={form} account={account} />
  ) : (
    <NftShortcut form={form} onOpen={jest.fn()} />
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useWalletNftCollections).mockReturnValue([cosmic, walk, ...WALLET_NFT_COLLECTIONS]);
  useItems.mockReturnValue(page);
});

it('selects a token with no image, shows the transfer warning and supports changing or removing it', async () => {
  const user = userEvent.setup();
  const { container } = render(<Picker />);
  expect(useItems).toHaveBeenCalledWith(account);
  await checkA11y(container);
  await user.click(screen.getByText(t + 'more'));
  expect(page.loadMore).toHaveBeenCalled();
  const item = screen.getByText(name + ' #0').closest('button')!;
  fireEvent.error(item.querySelector('img')!);
  expect(item.querySelector('img')).toBeNull();
  await user.click(item);
  expect(screen.getByRole('status')).toHaveTextContent(name + ' #0');
  expect(screen.getByText(t + 'transfer')).toBeVisible();
  await user.click(screen.getByText(t + 'change'));
  await user.click(screen.getByText(name + ' #0'));
  await user.click(screen.getByText(t + 'remove'));
  expect(screen.queryByText(t + 'transfer')).not.toBeInTheDocument();
  expect(screen.getByText('home.form.advanced.attachNft')).toBeVisible();
});

it('can paste an OpenSea item link when the collection RPC fails', async () => {
  useItems.mockReturnValue({ ...page, items: [], hasMore: false, isError: true });
  const user = userEvent.setup();
  render(<Picker />);
  await user.click(screen.getByText(t + 'retry'));
  expect(page.retry).toHaveBeenCalled();
  await user.click(screen.getByRole('tab', { name: 'OpenSea' }));
  const input = screen.getByLabelText(t + 'link');
  const choose = screen.getByText(t + 'choose');
  await user.click(input);
  await user.paste(`https://opensea.io/item/base/${address}/10`);
  expect(screen.getByRole('alert')).toBeVisible();
  expect(choose).toBeDisabled();
  await user.clear(input);
  await user.paste(`https://opensea.io/item/arbitrum/${address}/10`);
  await user.click(choose);
  expect(screen.getByRole('status')).toHaveTextContent(name + ' #10');
});

it('accepts manual input from outside the list and keeps all digits', async () => {
  useItems.mockReturnValue({ ...page, items: [], hasMore: false });
  const user = userEvent.setup();
  render(<Picker />);
  expect(screen.getByText(t + 'empty')).toBeVisible();
  await user.click(screen.getByText(t + 'manual'));
  const id = screen.getByLabelText('home.form.advanced.nftIdLabel');
  const choose = screen.getByText(t + 'choose');
  await user.type(screen.getByLabelText('home.form.advanced.nftContractLabel'), account);
  expect(choose).toBeDisabled();
  fireEvent.change(id, { target: { value: '1e20' } });
  expect(screen.getByRole('alert')).toBeVisible();
  expect(choose).toBeDisabled();
  const huge = (2n ** 256n - 1n).toString();
  fireEvent.change(id, { target: { value: huge } });
  await user.click(choose);
  expect(screen.getByRole('status')).toHaveTextContent(huge);
  expect(screen.getByRole('status')).toHaveTextContent(account);
});

it('keeps identical token numbers separate by contract and shows the correct transfer warning', async () => {
  const user = userEvent.setup();
  useItems.mockReturnValue({
    ...page,
    items: [
      { ...cosmic, tokenId: '0' },
      { ...walk, tokenId: '0' },
    ],
  });
  render(<Picker />);
  const card = (label: string) => screen.getByText(label).closest('button')!;
  expect(card('Cosmic Signature #0').querySelector('img')?.getAttribute('src')).toContain(
    '0xabcd/thumb_card.webp',
  );
  expect(card('Random Walk #0').querySelector('img')?.getAttribute('src')).toContain(
    '000000_black_thumb.jpg',
  );
  await user.click(card('Cosmic Signature #0'));
  expect(screen.getByText(t + 'transfer')).toBeVisible();
  expect(screen.getByRole('status').querySelector('img')?.getAttribute('src')).toContain(
    '0xabcd/thumb_card.webp',
  );
  await user.click(screen.getByText(t + 'change'));
  await user.click(card('Random Walk #0'));
  expect(screen.getByText(t + 'randomWalkTransfer')).toBeVisible();
  expect(screen.getByRole('status').querySelector('img')?.getAttribute('src')).toContain(
    '000000_black_thumb.jpg',
  );
  await user.click(screen.getByText(t + 'remove'));
  expect(screen.queryByText(t + 'randomWalkTransfer')).not.toBeInTheDocument();
});

it('resolves a pasted link against deployed addresses even when the wallet list failed', async () => {
  const user = userEvent.setup();
  useItems.mockReturnValue({ ...page, items: [], isError: true });
  render(<Picker />);
  await user.click(screen.getByRole('tab', { name: 'OpenSea' }));
  fireEvent.change(screen.getByLabelText(t + 'link'), {
    target: { value: 'https://opensea.io/item/arbitrum/' + walk.address + '/4079' },
  });
  await user.click(screen.getByText(t + 'choose'));
  expect(screen.getByRole('status')).toHaveTextContent('Random Walk #4079');
  expect(screen.getByRole('status').querySelector('img')?.getAttribute('src')).toContain(
    '004079_black_thumb.jpg',
  );
  expect(screen.getByText(t + 'randomWalkTransfer')).toBeVisible();
});

it('labels link previews separately and keeps the NFT selectable if its preview is missing', async () => {
  const user = userEvent.setup();
  const preview = WALLET_NFT_COLLECTIONS.find((c) => c.name === 'Government Toucans')!;
  useItems.mockReturnValue({ ...page, items: [{ ...preview, tokenId: '47019' }] });
  render(<Picker />);
  const card = screen.getByText('Government Toucans #47019').closest('button')!;
  const link = screen.getByRole('link', { name: /previewLink/ });
  expect(card).not.toContainElement(link);
  expect(link).toHaveAttribute('href', `https://opensea.io/item/arbitrum/${preview.address}/47019`);
  const img = card.querySelector('img')!;
  expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
  fireEvent.error(img);
  await user.click(card);
  expect(screen.getByRole('status')).toHaveTextContent('Government Toucans #47019');
  expect(screen.getByText(t + 'transfer')).toBeVisible();
});
