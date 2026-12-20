import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
const uid = '11111111-1111-4111-8111-111111111111'
try {
  await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
create table auth.users(id uuid primary key);
create table storage.objects(bucket_id text,name text,owner_id text);
create function auth.uid() returns uuid language sql as $$ select '${uid}'::uuid $$;
create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('aal',current_setting('test.aal')) $$;`)
  for (const file of [
    '01-campus',
    '02-profiles',
    '03-review',
    '04-community',
    '05-staff',
  ])
    await db.exec(readFileSync('docs/supabase/' + file + '.sql', 'utf8'))
  await db.exec(
    `insert into auth.users values('${uid}');insert into cv_profiles(nickname) values('测试');set test.aal='aal2';set role authenticated`,
  )
  const rpc = async (op, args = {}) =>
    (
      await db.query('select cv_staff($1,$2) result', [
        op,
        JSON.stringify(args),
      ])
    ).rows[0].result
  await assert.rejects(rpc('desk'), { code: '42501' })
  await db.exec(
    "reset role;insert into cv_reviewers values(auth.uid());set test.aal='aal1';set role authenticated",
  )
  await assert.rejects(rpc('desk'), { code: '42501' })
  await db.exec("set test.aal='aal2'")
  assert.equal((await rpc('desk')).role, 'reviewer')
  await assert.rejects(rpc('admin'), { code: '42501' })
  await db.exec(
    "reset role;insert into cv_admins values(auth.uid());insert into cv_photos(landmark_id,title,image_path,thumb_path) values('minghu','test','abc','xyz');set role authenticated",
  )
  const item = (await rpc('desk')).items[0]
  await rpc('decision', { photo: item.id, revision: 0, action: 'approved' })
  assert.equal((await rpc('desk')).published, 1)
  assert.equal((await rpc('admin')).members.length, 1)
  assert.equal((await rpc('log')).length, 1)
  assert.equal((await rpc('reports')).length, 0)
  console.log('staff tests passed')
} finally {
  await db.close()
}
