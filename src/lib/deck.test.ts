// @vitest-environment jsdom
import { expect, test } from "vitest";
import {
  emptyDeck,
  moveDeckId,
  readDeck,
  reorderDeckIds,
  toggleDeckId,
  writeDeck,
} from "./deck";

test("deck storage is per user and keeps order", () => {
  localStorage.clear();
  writeDeck("alex", { title: "Board readout", ids: ["a", "b", "a"] });
  expect(readDeck("alex")).toEqual({ title: "Board readout", ids: ["a", "b"] });
  expect(readDeck("sam")).toEqual(emptyDeck());
});

test("add, remove, and reorder keep a stable deck", () => {
  let deck = emptyDeck();
  deck = toggleDeckId(deck, "one");
  deck = toggleDeckId(deck, "two");
  deck = toggleDeckId(deck, "three");
  expect(deck.ids).toEqual(["one", "two", "three"]);
  deck = moveDeckId(deck, "three", -1);
  expect(deck.ids).toEqual(["one", "three", "two"]);
  deck = reorderDeckIds(deck, 0, 2);
  expect(deck.ids).toEqual(["three", "two", "one"]);
  deck = toggleDeckId(deck, "two");
  expect(deck.ids).toEqual(["three", "one"]);
});
