import type { CollectionOption, NftItem } from '../types/giveaway';

export const HERO_PLATE_URL =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/dc4ac5c7-4eee-48ab-814c-cbba3c9fd1b7.jpg';

export const HERO_VIDEO_URL =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/81764d30-8120-4ab5-8491-4dd852b82496.mp4';

export const COLLECTION_OPTIONS: CollectionOption[] = [
  {
    slug: 'mixed',
    label: 'Mixed Drop',
    tagline: 'Live mix of Pudgy Penguins, Doodles, Azuki & Cool Cats via OpenSea v2 API',
  },
  {
    slug: 'pudgypenguins',
    label: 'Pudgy Penguins',
    tagline: 'Live Pudgy Penguins NFTs & traits fetched via OpenSea v2 API',
  },
  {
    slug: 'doodles-official',
    label: 'Doodles',
    tagline: 'Live Doodles collectibles & metadata fetched via OpenSea v2 API',
  },
  {
    slug: 'azuki',
    label: 'Azuki',
    tagline: 'Live Azuki collectibles & traits fetched via OpenSea v2 API',
  },
  {
    slug: 'cool-cats-nft',
    label: 'Cool Cats',
    tagline: 'Live Cool Cats collectibles & metadata fetched via OpenSea v2 API',
  },
];

export const CURATED_NFTS: NftItem[] = [
  {
    id: 'zach-014',
    identifier: '14',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Cliffside Hearth #014',
    description:
      'A sunlit coastal cottage perched high on a breezy sea cliff — one of the four signature hero presents Zach set aside for early holiday claimants.',
    imageUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/37b0e4f8-9780-409b-9aa4-f855a9a4ef24.webp',
    fallbackImageUrl: '/src/assets/images/nft_snow_owl_1796172838879.jpg',
    contract: '0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/zach-christmas-present',
    creator: 'Zach Studio',
    featuredHeroIndex: 0,
    traits: [
      { traitType: 'Setting', value: 'Sea Cliff', rarityPct: '6.4%' },
      { traitType: 'Atmosphere', value: 'Clear Sky', rarityPct: '14.2%' },
      { traitType: 'Edition', value: 'Island Original', rarityPct: '4.0%' },
      { traitType: 'Gift Tier', value: 'Hero Present', rarityPct: '8.0%' },
    ],
  },
  {
    id: 'zach-088',
    identifier: '88',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Winter Tabby #088',
    description:
      'An orange kitten bundled in a sky-blue beanie and knitted scarf. A fan-favorite cozy collectible in Zach’s Christmas Present drop.',
    imageUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/02be94e0-6903-4edd-b5ec-a10eb62d166e.webp',
    fallbackImageUrl: '/src/assets/images/nft_holiday_shiba_1796172837352.jpg',
    contract: '0xbd3531da5cf5857e7cfaa92426877b022e612cf8',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/pudgypenguins',
    creator: 'Zach Studio',
    featuredHeroIndex: 1,
    traits: [
      { traitType: 'Companion', value: 'Orange Kitten', rarityPct: '5.1%' },
      { traitType: 'Headwear', value: 'Blue Beanie', rarityPct: '9.8%' },
      { traitType: 'Accessory', value: 'Cozy Scarf', rarityPct: '7.5%' },
      { traitType: 'Gift Tier', value: 'Hero Present', rarityPct: '8.0%' },
    ],
  },
  {
    id: 'zach-203',
    identifier: '203',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Sunny Sprout #203',
    description:
      'A cheerful smiling succulent resting in a warm terracotta pot. Minted on Ethereum and gifted gas-free by Zach.',
    imageUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/73e9f810-8b43-4548-a4b1-830b1b99cdfd.webp',
    fallbackImageUrl: '/src/assets/images/nft_gingerbread_bot_1796172839631.jpg',
    contract: '0x8a90cab2b38dba80c64b7734e58ee1db38b8992e',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/doodles-official',
    creator: 'Zach Studio',
    featuredHeroIndex: 2,
    traits: [
      { traitType: 'Botanical', value: 'Smiling Succulent', rarityPct: '3.9%' },
      { traitType: 'Vessel', value: 'Terracotta Pot', rarityPct: '11.0%' },
      { traitType: 'Mood', value: 'Bright & Cheerful', rarityPct: '16.5%' },
      { traitType: 'Gift Tier', value: 'Hero Present', rarityPct: '8.0%' },
    ],
  },
  {
    id: 'zach-419',
    identifier: '419',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Holiday Ranger #419',
    description:
      'A golden retriever sporting a classic cowboy hat and bright red bandana — ready to ride straight into your Ethereum wallet.',
    imageUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/fde79b9a-ae7c-439f-9a96-f727754defb7.webp',
    fallbackImageUrl: '/src/assets/images/nft_penguin_skater_1796172836340.jpg',
    contract: '0xed5af388653567af2f388e6224dc7c4b3241c544',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/azuki',
    creator: 'Zach Studio',
    featuredHeroIndex: 3,
    traits: [
      { traitType: 'Companion', value: 'Golden Retriever', rarityPct: '4.6%' },
      { traitType: 'Headwear', value: 'Cowboy Hat', rarityPct: '6.2%' },
      { traitType: 'Neckwear', value: 'Red Bandana', rarityPct: '8.9%' },
      { traitType: 'Gift Tier', value: 'Hero Present', rarityPct: '8.0%' },
    ],
  },
  {
    id: 'zach-512',
    identifier: '512',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Frosty Owl #512',
    description:
      'A fluffy snowy owl wrapped in a golden knit scarf and striped earmuffs perched on a frosted pine branch.',
    imageUrl: '/src/assets/images/nft_snow_owl_1796172838879.jpg',
    fallbackImageUrl: '/src/assets/images/nft_snow_owl_1796172838879.jpg',
    contract: '0xbd3531da5cf5857e7cfaa92426877b022e612cf8',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/pudgypenguins',
    creator: 'Zach Holiday Edition',
    traits: [
      { traitType: 'Species', value: 'Snowy Owl', rarityPct: '2.8%' },
      { traitType: 'Scarf', value: 'Marigold Knit', rarityPct: '7.1%' },
      { traitType: 'Backdrop', value: 'Alpine Pine', rarityPct: '12.4%' },
      { traitType: 'Season', value: 'Winter Drop', rarityPct: '100%' },
    ],
  },
  {
    id: 'zach-607',
    identifier: '607',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Gingerbot #607',
    description:
      'A warm gingerbread automaton decorated with royal icing gears and peppermint antennas, freshly baked for the vault.',
    imageUrl: '/src/assets/images/nft_gingerbread_bot_1796172839631.jpg',
    fallbackImageUrl: '/src/assets/images/nft_gingerbread_bot_1796172839631.jpg',
    contract: '0x8a90cab2b38dba80c64b7734e58ee1db38b8992e',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/doodles-official',
    creator: 'Zach Holiday Edition',
    traits: [
      { traitType: 'Chassis', value: 'Spiced Gingerbread', rarityPct: '3.1%' },
      { traitType: 'Trim', value: 'White Royal Icing', rarityPct: '9.4%' },
      { traitType: 'Antenna', value: 'Peppermint Twin', rarityPct: '4.5%' },
      { traitType: 'Season', value: 'Winter Drop', rarityPct: '100%' },
    ],
  },
  {
    id: 'zach-731',
    identifier: '731',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Gift Penguin #731',
    description:
      'A rosy-cheeked emperor chick wearing red retro shades and holding a bright yellow Christmas box wrapped with a scarlet bow.',
    imageUrl: '/src/assets/images/nft_penguin_skater_1796172836340.jpg',
    fallbackImageUrl: '/src/assets/images/nft_penguin_skater_1796172836340.jpg',
    contract: '0xbd3531da5cf5857e7cfaa92426877b022e612cf8',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/pudgypenguins',
    creator: 'Zach Holiday Edition',
    traits: [
      { traitType: 'Eyewear', value: 'Retro Red Shades', rarityPct: '5.5%' },
      { traitType: 'Headwear', value: 'Sky Pom Beanie', rarityPct: '10.2%' },
      { traitType: 'Held Item', value: 'Gold Present Box', rarityPct: '1.9%' },
      { traitType: 'Season', value: 'Winter Drop', rarityPct: '100%' },
    ],
  },
  {
    id: 'zach-845',
    identifier: '845',
    collection: 'zach-holiday-vault',
    collectionName: "Zach's Christmas Vault",
    name: 'Antler Shiba #845',
    description:
      'A joyful Shiba Inu wearing a snowflake knit sweater and festive holly antlers under clear winter clouds.',
    imageUrl: '/src/assets/images/nft_holiday_shiba_1796172837352.jpg',
    fallbackImageUrl: '/src/assets/images/nft_holiday_shiba_1796172837352.jpg',
    contract: '0xed5af388653567af2f388e6224dc7c4b3241c544',
    chain: 'ethereum',
    tokenStandard: 'ERC721',
    openseaUrl: 'https://opensea.io/collection/azuki',
    creator: 'Zach Holiday Edition',
    traits: [
      { traitType: 'Sweater', value: 'Sky Snowflake Knit', rarityPct: '6.8%' },
      { traitType: 'Headwear', value: 'Holly Antlers', rarityPct: '4.2%' },
      { traitType: 'Sky', value: 'Cloudy Daylight', rarityPct: '15.0%' },
      { traitType: 'Season', value: 'Winter Drop', rarityPct: '100%' },
    ],
  },
];

export const HERO_ISLAND_NFTS: NftItem[] = CURATED_NFTS.slice(0, 4);
