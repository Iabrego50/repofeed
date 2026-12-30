export type DeckState = {
  title: string;
  ids: string[];
};

const deckKey = (user: string) => "deck-" + user;

export function emptyDeck(): DeckState {
  return { title: "Research deck", ids: [] };
}

export function readDeck(user: string): DeckState {
  try {
    const raw = JSON.parse(localStorage.getItem(deckKey(user)) || "null") as
      | Partial<DeckState>
      | null;
    if (!raw || typeof raw !== "object") return emptyDeck();
    const ids = Array.isArray(raw.ids)
      ? raw.ids.filter((id): id is string => typeof id === "string")
      : [];
    const title =
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim().slice(0, 80)
        : emptyDeck().title;
    return { title, ids: [...new Set(ids)] };
  } catch {
    return emptyDeck();
  }
}

export function writeDeck(user: string, deck: DeckState) {
  localStorage.setItem(
    deckKey(user),
    JSON.stringify({
      title: deck.title.trim().slice(0, 80) || emptyDeck().title,
      ids: [...new Set(deck.ids)],
    }),
  );
}

export function toggleDeckId(deck: DeckState, id: string): DeckState {
  return deck.ids.includes(id)
    ? { ...deck, ids: deck.ids.filter((item) => item !== id) }
    : { ...deck, ids: [...deck.ids, id] };
}

export function moveDeckId(deck: DeckState, id: string, delta: number): DeckState {
  const index = deck.ids.indexOf(id);
  const next = index + delta;
  if (index < 0 || next < 0 || next >= deck.ids.length) return deck;
  const ids = [...deck.ids];
  const [moved] = ids.splice(index, 1);
  ids.splice(next, 0, moved!);
  return { ...deck, ids };
}

export function reorderDeckIds(deck: DeckState, from: number, to: number): DeckState {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= deck.ids.length ||
    to >= deck.ids.length
  ) {
    return deck;
  }
  const ids = [...deck.ids];
  const [moved] = ids.splice(from, 1);
  ids.splice(to, 0, moved!);
  return { ...deck, ids };
}
