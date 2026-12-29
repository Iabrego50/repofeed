import { describe, expect, test } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import {
  hashInviteToken,
  inviteStatus,
  newInviteToken,
  tokensMatch,
} from "./api/_lib/invites";
import { prioritizeSnacks } from "./src/lib/member";

describe("invite tokens", () => {
  test("hashes are unguessable, comparable, and unique", () => {
    const token = newInviteToken();
    expect(token.length).toBeGreaterThan(30);
    const hash = hashInviteToken(token);
    expect(hash).toHaveLength(64);
    expect(tokensMatch(token, hash)).toBe(true);
    expect(tokensMatch(token + "x", hash)).toBe(false);
    expect(hashInviteToken(newInviteToken())).not.toBe(hash);
  });

  test("invite status prefers accepted, then revoked, then expiry", () => {
    expect(
      inviteStatus({
        accepted_at: "2026-01-01",
        revoked_at: null,
        expires_at: "2099-01-01",
      }),
    ).toBe("accepted");
    expect(
      inviteStatus({
        accepted_at: null,
        revoked_at: "2026-01-01",
        expires_at: "2099-01-01",
      }),
    ).toBe("revoked");
    expect(
      inviteStatus({
        accepted_at: null,
        revoked_at: null,
        expires_at: "2000-01-01",
      }),
    ).toBe("expired");
  });
});

test("preferred topics rise to the front of the feed", () => {
  const items = [
    { id: "1", topic: "Support" },
    { id: "2", topic: "Checkout" },
    { id: "3", topic: "Payments" },
  ];
  expect(prioritizeSnacks(items, ["Payments", "Checkout"]).map((row) => row.id)).toEqual([
    "3",
    "2",
    "1",
  ]);
});

test("members can update only their own onboarding fields", async () => {
  const pg = new PGlite();
  const uid = (i: number) => "00000000-0000-4000-8000-00000000000" + i;
  await pg.exec(`create schema storage;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
create role authenticated;grant usage on schema storage to authenticated; grant all on storage.objects to authenticated;create role anon;create schema auth;
grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key);
insert into auth.users values ('${uid(1)}'),('${uid(2)}'),('${uid(3)}');
create function auth.uid() returns uuid language sql as $$select current_setting('app.user_id')::uuid$$;`);
  await pg.exec(readFileSync("setup.sql", "utf8"));
  await pg.exec(`insert into snack_members(id,role,display_name) values
    ('${uid(1)}','researcher','Riley'),
    ('${uid(2)}','viewer','Alex');
    insert into snack_invites(email,display_name,role,token_hash,expires_at,created_by)
    values ('viewer@example.com','Alex','viewer','abc', now() + interval '7 days', '${uid(1)}');`);
  await pg.exec(`set role authenticated; set app.user_id='${uid(2)}';`);
  expect(
    (
      await pg.query(
        "update snack_members set display_name='Alex R', topics=array['Checkout'], onboarded_at=now() returning display_name, topics, role",
      )
    ).rows,
  ).toMatchObject([{ display_name: "Alex R", role: "viewer" }]);
  await expect(
    pg.query("update snack_members set role='researcher'"),
  ).rejects.toThrow();
  await pg.exec(`set app.user_id='${uid(3)}'`);
  expect(
    (await pg.query("update snack_members set display_name='Nope' returning id"))
      .rows,
  ).toHaveLength(0);
  expect(
    (await pg.query("select email, role from snack_invites")).rows,
  ).toHaveLength(0);
  await pg.exec(`set app.user_id='${uid(1)}'`);
  expect((await pg.query("select email, role from snack_invites")).rows).toEqual([
    { email: "viewer@example.com", role: "viewer" },
  ]);
  await expect(pg.query("select token_hash from snack_invites")).rejects.toThrow();
  await pg.close();
}, 20000);
