import { resolve } from 'node:path'
import { build } from 'vite'

// Loopback only. Test identities, local database and pictures are separate from
// both the production service and the static Pages build.
Object.assign(process.env, {
  VITE_GALLERY_BACKEND: 'community',
  VITE_GALLERY_PREVIEW: '0',
  VITE_SUPABASE_URL: '',
  VITE_SUPABASE_ANON_KEY: '',
  CAMPUS_AI_ENDPOINT: '',
  CV_TEST: '1',
  CV_TEST_DIR: resolve('.local/cv-test-campus'),
  CV_WEB: resolve('standalone/community-site'),
  PORT: process.env.PORT || '8793',
})
await build({
  configLoader: 'native',
  envFile: false,
  logLevel: 'warn',
  build: { outDir: process.env.CV_WEB },
})
if (!process.argv.includes('--build-only')) {
  process.env.NODE_ENV = 'test'
  const role = process.argv.find(arg => /^--(remove-)?reviewer=/.test(arg))
  if (role) {
    const { demoReviewer } = await import('./demo-reviewer.mjs')
    const db = await import('../server/community-db.mjs')
    const remove = role.startsWith('--remove-')
    try {
      await demoReviewer(db, role.slice(role.indexOf('=') + 1).trim().toLowerCase(), remove)
      console.log(remove ? '已撤销本机测试审核权限。' : '已设置本机审核账号，进入 /#/review/login 登录。')
    } catch (error) {
      console.warn(error.message)
    }
  }
  await import('../server/community.mjs')
  console.log('仅供本机体验。使用 @example.test 虚拟邮箱注册，请勿使用真实资料。')
}
