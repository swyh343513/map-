// Only the local demo command can assign an existing test account this role.
// No HTTP route, default password or production database access.
export async function demoReviewer(db, email, remove = false) {
  if (!db.isolated || !/^[^\s@]+@example\.test$/.test(email))
    throw Error('仅支持本机体验环境中已注册的 @example.test 邮箱')
  await db.tx(async (d) => {
    const user = await d.one('select id from auth.users where email=$1', email)
    if (!user) throw Error('请先在本机体验站注册该测试邮箱，再重启并指定审核账号。')
    if (remove) {
      await d.all('delete from cv_reviewers where user_id=$1', user.id)
      await d.all('delete from sessions where uid=$1 and staff', user.id)
    } else {
      await d.all('insert into cv_reviewers(user_id) values($1) on conflict do nothing', user.id)
    }
  })
}
