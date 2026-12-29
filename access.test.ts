import { test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
test("roles enforce publication and editing boundaries", async () => {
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
  await pg.exec(`insert into snack_members(id,role) values ('${uid(1)}','researcher'),('${uid(2)}','viewer');
set role authenticated; set app.user_id='${uid(1)}';
insert into snacks(id,title,topic,study,detail,live,art) values(gen_random_uuid(),'a','b','c','d',true,1),('${uid(7)}','e','f','g','h',false,2);`);
  await pg.exec(
    "update snacks set media=true;insert into storage.objects select 'snap-clips',id::text||'.mp4' from snacks",
  );
  const media = async () =>
    (await pg.query("select * from storage.objects")).rows;
  expect(await media()).toHaveLength(2);
  const rows = async () => (await pg.query("select * from snacks")).rows;
  expect(await rows()).toHaveLength(2);
  const root = uid(9);
  await pg.exec(
    `insert into snack_discussion(id,reel,kind,body) select '${root}',id,'Question','What changed?' from snacks where live`,
  );
  await pg.query(
    "insert into snack_discussion(reel,kind) select id,'Agree' from snacks where not live",
  );
  await pg.exec(`set app.user_id='${uid(2)}' `);
  await expect(
    pg.query(
      `insert into snack_discussion(reel,kind) values('${uid(7)}','Surprised')`,
    ),
  ).rejects.toThrow();
  expect(await media()).toHaveLength(1);
  await pg.exec(
    `insert into snack_discussion(parent,reel,kind,body) select '${root}',id,'Note','The total' from snacks; insert into snack_discussion(reel,kind) select id,'Agree' from snacks;`,
  );
  await expect(
    pg.query(
      "insert into snack_discussion(reel,kind) select id,'Agree' from snacks",
    ),
  ).rejects.toThrow();
  expect(
    (await pg.query("delete from snack_discussion returning id")).rows,
  ).toHaveLength(2);
  expect((await pg.query("select * from snack_discussion")).rows).toHaveLength(
    1,
  );
  expect(await rows()).toMatchObject([{ live: true }]);
  expect((await pg.query("delete from snacks returning id")).rows).toHaveLength(
    0,
  );
  expect(
    (await pg.query("update snacks set title='bad' returning id")).rows,
  ).toHaveLength(0);
  await expect(
    pg.query("update snack_members set role='researcher'"),
  ).rejects.toThrow();
  expect(
    (
      await pg.query(
        "update snack_members set display_name='Maya Chen', topics=array['Checkout'], onboarded_at=now() where id='" +
          uid(2) +
          "' returning display_name, topics",
      )
    ).rows,
  ).toMatchObject([{ display_name: "Maya Chen", topics: ["Checkout"] }]);
  expect(
    (
      await pg.query(
        "update snack_members set display_name='Nope' where id='" + uid(1) + "' returning id",
      )
    ).rows,
  ).toHaveLength(0);
  await expect(pg.query("select * from snack_invites")).rejects.toThrow();
  await expect(
    pg.query(
      "insert into snacks(id,title,topic,study,detail,art) values(gen_random_uuid(),'a','b','c','d',1)",
    ),
  ).rejects.toThrow();
  await pg.exec(`set app.user_id='${uid(1)}'`);
  expect(
    (
      await pg.query(
        "update snack_discussion set handled_at=now() where body<>'' returning id",
      )
    ).rows.length,
  ).toBeGreaterThan(0);
  await pg.exec(
    `insert into snacks(id,title,topic,study,detail,live,art) values('${uid(8)}','draft','b','c','d',false,1)`,
  );
  await pg.exec(
    `insert into snack_discussion(reel,kind,body) values('${uid(8)}','Question','Draft question')`,
  );
  expect(
    (
      await pg.query(
        `select * from snack_discussion where reel='${uid(8)}'`,
      )
    ).rows,
  ).toHaveLength(1);
  await pg.exec(`set app.user_id='${uid(2)}'`);
  expect(
    (
      await pg.query(
        `select * from snack_discussion where reel='${uid(8)}'`,
      )
    ).rows,
  ).toHaveLength(0);
  expect(
    (
      await pg.query(
        "update snack_discussion set handled_at=null returning id",
      )
    ).rows,
  ).toHaveLength(0);
  await pg.exec(`set app.user_id='${uid(3)}'`);
  expect((await pg.query("select * from snack_discussion")).rows).toHaveLength(
    0,
  );
  expect(await media()).toHaveLength(0);
  expect(await rows()).toHaveLength(0);
  await pg.exec("reset role; set role anon");
  await expect(rows()).rejects.toThrow();
  await pg.close();
}, 20000);
