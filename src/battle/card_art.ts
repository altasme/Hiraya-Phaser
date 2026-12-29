// Approved signature-move paintings (ART art/attack-card-art-v1 e071e5a + pilot): one per Special card, 480x320 WebP made from ART's 1536x1024 originals (no other change).
// Loaded on demand by the battle scene; a card without art simply shows no picture.
export const CARD_ART: ReadonlySet<string> = new Set([
  'card_verdant_tempest', 'card_seismic_ruin', 'card_venomous_eclipse', 'card_breaker_crest', 'card_stormcoil', 'card_bastion_protocol', 'card_starfall_sigil', 'card_miasma_bloom',
]);
export const artKey = (cardId: string): string => 'cardart_' + cardId;
export const artUrl = (cardId: string): string => `assets/cards/${cardId.replace(/^card_/, '')}.webp`;
