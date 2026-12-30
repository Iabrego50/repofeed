-- PROPOSAL ONLY. Do not apply until the owner reviews the table in the PR.
-- Requires supabase/migrations/20261230130000_snack_speaker_type.sql first.
-- Values come only from each live reel's title, detail, quote, study, and topic.
-- Storyboards do not name a speaker.

begin;

-- Business Storytelling lines are source maxims, not interview speech.
update public.snacks set speaker_type = 'Author' where id = '285fd68a-6263-46c3-befc-a6891ebab7c9';
update public.snacks set speaker_type = 'Author' where id = '1c8e4107-c7a2-4f86-829c-fe780270c1e8';
update public.snacks set speaker_type = 'Author' where id = '2e6129e2-c1b9-44d9-b463-1958ce7fad77';
update public.snacks set speaker_type = 'Author' where id = '5f52af4a-1c94-4304-a279-e2d62e1e89e0';
update public.snacks set speaker_type = 'Author' where id = '384cd80a-3279-443b-acb0-6171a5df2dbe';
update public.snacks set speaker_type = 'Author' where id = '24c8971b-d8c9-4f9d-88d5-77cd6e530b6f';
update public.snacks set speaker_type = 'Author' where id = 'ad38d2a7-8be6-44a7-8e64-92210fc4a393';
update public.snacks set speaker_type = 'Author' where id = '16d6b20f-9fe1-4e00-b5bc-ce5c6de74e7b';

-- Psychological Safety lines are study guidance unless the quote is a session line.
update public.snacks set speaker_type = 'Researcher' where id = '00bb8662-8979-4a2a-965c-e6387d074207';
update public.snacks set speaker_type = 'Researcher' where id = '9e6a642a-bf40-4a03-9d04-9a0b6244071c';
update public.snacks set speaker_type = 'Researcher' where id = '76f0e069-52f5-4ba8-b53c-66f011c03d06';
update public.snacks set speaker_type = 'Researcher' where id = '7facc759-5bf0-4cda-b8a7-12fd18da56a3';
update public.snacks set speaker_type = 'Researcher' where id = '364cdcf0-d6ec-450b-807c-4a19f4588689';
update public.snacks set speaker_type = 'Researcher' where id = '805c4bda-6318-418b-9045-2e7c71cc550e';
update public.snacks set speaker_type = 'Researcher' where id = '786cc579-c0a6-48c1-9125-23a024543e25';
update public.snacks set speaker_type = 'Facilitator' where id = 'dce62d1f-a7ee-4344-9c77-2e7224e6b54f';
update public.snacks set speaker_type = 'Researcher' where id = 'b5a7950d-ffb4-408e-89d0-77007cc925b0';
-- ba84de66-cc59-40ad-b5be-7a3a2fc3cb0c has no quote; leave speaker_type empty.
update public.snacks set speaker_type = 'Researcher' where id = 'c3b59f3a-677a-4ba0-a3e2-a613ae317b07';
update public.snacks set speaker_type = 'Researcher' where id = '0e008c1a-4040-46fd-b301-bd5822ed4193';
update public.snacks set speaker_type = 'Researcher' where id = 'e70bd776-7b7e-4907-afa0-babae6cca343';

commit;
