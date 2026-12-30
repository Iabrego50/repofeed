export type DeckPhoto = {
  id: string;
  file: string;
  src: string;
  alt: string;
  photographer: string;
  source: string;
  license: "Unsplash License" | "Pexels License";
};

const photo = (
  id: string,
  file: string,
  alt: string,
  photographer: string,
  source: string,
  license: DeckPhoto["license"],
): DeckPhoto => ({
  id,
  file,
  src: "/deck-photos/" + file,
  alt,
  photographer,
  source,
  license,
});

/** Curated license-free photographs. Reel stills are never used. */
export const DECK_PHOTOS: DeckPhoto[] = [
  photo(
    "workshop-notes",
    "workshop-notes.jpg",
    "Hands sorting notes during a research workshop",
    "Muhammad Jawadur Rahman",
    "https://www.pexels.com/photo/collaborative-team-meeting-with-casual-notes-32074767/",
    "Pexels License",
  ),
  photo(
    "workshop-table",
    "workshop-table.jpg",
    "A team working through cards and notes at a workshop table",
    "Cristian Pedroso",
    "https://www.pexels.com/photo/team-collaboration-workshop-with-brainstorming-38397848/",
    "Pexels License",
  ),
  photo(
    "checkout-counter",
    "checkout-counter.jpg",
    "A customer paying at a store counter",
    "Tom Tillhub",
    "https://www.pexels.com/photo/customer-paying-for-her-shopping-at-the-counter-6925905/",
    "Pexels License",
  ),
  photo(
    "phone-checkout",
    "phone-checkout.jpg",
    "A shopper paying with a phone at checkout",
    "Jack Sparrow",
    "https://www.pexels.com/photo/paying-with-a-smartphone-4199525/",
    "Pexels License",
  ),
  photo(
    "phone-terminal",
    "phone-terminal.jpg",
    "A phone held over a payment terminal",
    "Pavel Danilyuk",
    "https://www.pexels.com/photo/a-person-making-payment-using-smartphone-6812431/",
    "Pexels License",
  ),
  photo(
    "card-terminal",
    "card-terminal.jpg",
    "A phone payment beside a coffee on a cafe counter",
    "Clay Banks",
    "https://unsplash.com/photos/person-putting-magstripe-card-near-black-card-terminal-tgquMvhNLc4",
    "Unsplash License",
  ),
  photo(
    "receipts",
    "receipts.jpg",
    "Hands reviewing receipts beside a calculator",
    "kaboompics",
    "https://www.pexels.com/photo/hands-holding-receipt-and-notes-5900135/",
    "Pexels License",
  ),
  photo(
    "furniture-shop",
    "furniture-shop.jpg",
    "Shoppers looking at a sofa in a furniture store",
    "Antoni Shkraba",
    "https://www.pexels.com/photo/man-and-woman-in-furniture-shop-choosing-pillows-5486158/",
    "Pexels License",
  ),
  photo(
    "living-room",
    "living-room.jpg",
    "A living room with a sofa and coffee table",
    "Alef Morais",
    "https://unsplash.com/photos/ncP6nMaUCPs",
    "Unsplash License",
  ),
  photo(
    "tech-store",
    "tech-store.jpg",
    "Shoppers inside an electronics store",
    "Terry Chan",
    "https://www.pexels.com/photo/modern-store-experience-in-kuala-lumpur-mall-28991705/",
    "Pexels License",
  ),
  photo(
    "research-wall",
    "research-wall.jpg",
    "Sticky notes on a research planning board",
    "Daria Nepriakhina",
    "https://unsplash.com/photos/printed-sticky-notes-glued-on-board-zoCDWPuiRuA",
    "Unsplash License",
  ),
];

const BY_ID = new Map(DECK_PHOTOS.map((item) => [item.id, item]));

const RULES: { keys: string[]; ids: string[] }[] = [
  {
    keys: ["payday", "payment", "friday", "debit", "payroll"],
    ids: ["receipts", "card-terminal"],
  },
  {
    keys: ["approval", "application", "approved", "applicant"],
    ids: ["phone-terminal", "card-terminal"],
  },
  {
    keys: ["support", "reminder", "diary"],
    ids: ["research-wall", "workshop-notes"],
  },
  {
    keys: ["couch", "furniture", "living"],
    ids: ["living-room", "furniture-shop"],
  },
  {
    keys: ["checkout", "cashier", "total cost"],
    ids: ["phone-checkout", "phone-terminal"],
  },
  {
    keys: ["store", "merchant", "associate", "electronics", "retail"],
    ids: ["tech-store", "phone-checkout", "card-terminal"],
  },
];

function hash(value: string) {
  let n = 0;
  for (const char of value) n = (n * 33 + char.charCodeAt(0)) >>> 0;
  return n;
}

export function deckPhoto(id: string): DeckPhoto {
  return BY_ID.get(id) ?? DECK_PHOTOS[0];
}

export function titlePhoto(): DeckPhoto {
  return deckPhoto("workshop-table");
}

function hasKey(text: string, key: string) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(?:^|[^a-z0-9])" + escaped + "(?:$|[^a-z0-9])").test(text);
}

function ruleFor(text: string) {
  const lower = text.toLowerCase();
  return RULES.find((item) => item.keys.some((key) => hasKey(lower, key)));
}

/** Study keywords win, then topic, then headline, so a merchant study is not filed as checkout. */
export function photoChoices(card: {
  topic: string;
  study: string;
  headline: string;
}) {
  const rule =
    ruleFor(card.study) ??
    ruleFor(card.topic) ??
    ruleFor(card.headline) ??
    ruleFor([card.topic, card.study, card.headline].join(" "));
  return rule?.ids ?? DECK_PHOTOS.map((item) => item.id);
}

/** Pick a photograph from study, topic, and headline. Same input always returns the same photo. */
export function photoForReel(
  card: { id: string; topic: string; study: string; headline: string },
  index = 0,
): DeckPhoto {
  const ids = photoChoices(card);
  const start = hash(card.id || card.headline) % ids.length;
  return deckPhoto(ids[(start + index) % ids.length]);
}

/** Prefer a photo that has not already been used on this deck, then fall back to the stable pick. */
export function photoForDeck(
  card: { id: string; topic: string; study: string; headline: string },
  index: number,
  used: Set<string>,
): DeckPhoto {
  const ids = photoChoices(card);
  for (let step = 0; step < ids.length; step += 1) {
    const photo = deckPhoto(ids[(index + step) % ids.length]);
    if (!used.has(photo.id)) {
      used.add(photo.id);
      return photo;
    }
  }
  const reserved = new Set(["workshop-table", "research-wall"]);
  for (const item of DECK_PHOTOS) {
    if (!used.has(item.id) && !reserved.has(item.id)) {
      used.add(item.id);
      return item;
    }
  }
  const photo = photoForReel(card, index);
  used.add(photo.id);
  return photo;
}

export function photoCreditLine(item: DeckPhoto) {
  return (
    item.alt +
    " — " +
    item.photographer +
    " — " +
    item.license +
    " — " +
    item.source
  );
}

export function photoCreditNotes(ids: string[]) {
  const unique = [...new Set(ids)].map((id) => deckPhoto(id));
  return ["Photo credits", ...unique.map(photoCreditLine)].join("\n");
}
