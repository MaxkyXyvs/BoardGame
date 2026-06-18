import { Card } from './types';

const CARD_DEFINITIONS: { rank: number; count: number; name: string; nameTH: string }[] = [
  { rank: 1, count: 1, name: 'The Great Dalmuti', nameTH: 'กษัตริย์ดัลมูตี้' },
  { rank: 2, count: 2, name: 'Archbishop', nameTH: 'อาร์คบิชอป' },
  { rank: 3, count: 3, name: 'Earl Marshal', nameTH: 'จอมพล' },
  { rank: 4, count: 4, name: 'Baroness', nameTH: 'บารอนเนส' },
  { rank: 5, count: 5, name: 'Abbess', nameTH: 'หัวหน้าแม่ชี' },
  { rank: 6, count: 6, name: 'Knight', nameTH: 'อัศวิน' },
  { rank: 7, count: 7, name: 'Seamstress', nameTH: 'ช่างเย็บผ้า' },
  { rank: 8, count: 8, name: 'Mason', nameTH: 'ช่างก่ออิฐ' },
  { rank: 9, count: 9, name: 'Cook', nameTH: 'คนทำอาหาร' },
  { rank: 10, count: 10, name: 'Shepherdess', nameTH: 'คนเลี้ยงแกะ' },
  { rank: 11, count: 11, name: 'Stonecutter', nameTH: 'ช่างตัดหิน' },
  { rank: 12, count: 12, name: 'Peasant', nameTH: 'ชาวนา' },
  { rank: 13, count: 2, name: 'Jester', nameTH: 'ตัวตลก' },
];

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  let idCounter = 0;

  for (const def of CARD_DEFINITIONS) {
    for (let i = 0; i < def.count; i++) {
      deck.push({
        id: `dalmuti_card_${idCounter++}`,
        rank: def.rank,
        name: def.name,
        nameTH: def.nameTH,
      });
    }
  }

  return shuffle(deck);
}

export function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sortHand(hand: Card[]): Card[] {
  // Sort ascending by rank (1 is best, so 1 comes first). Jesters (13) at the end.
  return [...hand].sort((a, b) => a.rank - b.rank);
}
