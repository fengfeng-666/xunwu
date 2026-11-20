// 配置端到端测试目录、本地联调地址和可选的 Chromium 浏览器渠道。
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL,
  },
})
