export interface NftTrait {
  traitType: string;
  value: string;
  rarityPct?: string;
}

export interface NftItem {
  id: string;
  identifier: string;
  collection: string;
  collectionName: string;
  name: string;
  description: string;
  imageUrl: string;
  fallbackImageUrl: string;
  contract: string;
  chain: string;
  tokenStandard: string;
  openseaUrl: string;
  creator: string;
  rarityRank?: number;
  traits: NftTrait[];
  featuredHeroIndex?: number;
}

export type FeaturedCollectionSlug =
  | 'mixed'
  | 'pudgypenguins'
  | 'doodles-official'
  | 'azuki'
  | 'cool-cats-nft';

export type CollectionSlug = FeaturedCollectionSlug | (string & {});

export interface CollectionOption {
  slug: FeaturedCollectionSlug;
  label: string;
  tagline: string;
}

export interface NftsApiResponse {
  source: 'opensea' | 'curated';
  collection: string;
  account?: string;
  apiKeyConfigured: boolean;
  notice?: string;
  nfts: NftItem[];
}

export type ClaimStatus = 'Reserved' | 'Sent';

export interface ClaimSubmission {
  ethAddress: string;
  telegram: string;
  xHandle: string;
  preferredNftId?: string;
  preferredNftName?: string;
  referralCode?: string;
}

export interface PublicClaimRecord {
  id: string;
  ticketNumber: string;
  maskedEthAddress: string;
  telegram: string;
  xHandle: string;
  preferredNftId: string | null;
  preferredNftName: string;
  referralCode: string | null;
  status: ClaimStatus;
  createdAt: string;
}

export interface FullClaimRecord extends PublicClaimRecord {
  ethAddress: string;
}

export interface ClaimsFeedResponse {
  totalClaimed: number;
  maxSpots: number;
  spotsRemaining: number;
  recentClaims: PublicClaimRecord[];
}

export interface ClaimCreateResponse {
  claim: PublicClaimRecord;
  totalClaimed: number;
  spotsRemaining: number;
}
