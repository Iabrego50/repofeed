export type TalkEntry = {
  id: string;
  reel: string;
  author: string;
  name: string;
  body: string;
  kind: string;
  parent: string | null;
  created_at: string;
  handled_at?: string | null;
};

export const reactionKinds = ["Agree", "Surprised", "Push back"] as const;
export const postKinds = ["Note", "Question", "Action"] as const;

const examples = [
  [
    "Maya Chen",
    "Question",
    "Did shoppers look for the total before applying or only after approval?",
  ],
  [
    "Theo Brooks",
    "Note",
    "Before applying. One shopper went back to the product page twice to compare prices.",
  ],
  [
    "Avery Kim",
    "Action",
    "Let’s test the total next to the payment amount in the next checkout study.",
  ],
  [
    "Lena Fox",
    "Note",
    "I’d like to see how often payday and due dates fall on different weeks.",
  ],
  [
    "Maya Chen",
    "Question",
    "Could the approval screen show what to tell the cashier?",
  ],
  [
    "Theo Brooks",
    "Action",
    "Compare reminder wording with the top reasons people call support.",
  ],
  [
    "Avery Kim",
    "Question",
    "Which phrases do new associates struggle to explain?",
  ],
] as const;

export function talkKey(reel: string) {
  return "talk:" + reel;
}

export function demoTalk(reel: string): TalkEntry[] {
  if (!reel.startsWith("sample")) return [];
  const n = Number(reel.slice(6));
  const rows: TalkEntry[] = [];
  function add(
    name: string,
    kind: string,
    body = "",
    parent: string | null = null,
  ) {
    const id = reel + "-demo" + rows.length;
    rows.push({
      reel,
      id,
      author: id,
      name,
      kind,
      body,
      parent,
      created_at: new Date(
        Date.now() -
          (rows.length === 0 ? 48 : rows.length === 1 ? 31 : 12) * 60000,
      ).toISOString(),
      handled_at: null,
    });
  }
  examples.forEach(([name, k, body], i) => {
    if (n === 0 ? i < 3 : i === n + 2)
      add(name, k, body, i === 1 ? reel + "-demo0" : null);
  });
  reactionKinds.forEach((k, i) => {
    for (let j = 0; j < [8, 3, 1][i] - n; j++) add("", k);
  });
  return rows;
}

export function readLocalTalk(reel: string): TalkEntry[] {
  const stored = localStorage.getItem(talkKey(reel));
  if (stored) return JSON.parse(stored) as TalkEntry[];
  const rows = demoTalk(reel);
  if (rows.length) localStorage.setItem(talkKey(reel), JSON.stringify(rows));
  return rows;
}

export function writeLocalTalk(reel: string, rows: TalkEntry[]) {
  localStorage.setItem(talkKey(reel), JSON.stringify(rows));
}

export function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}
