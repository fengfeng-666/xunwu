// 启用 Vue 构建插件，并将本地会话请求代理到 Java 业务服务。
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const proxy = {
  '/api/conversations': {
    target: process.env.API_PROXY_TARGET ?? 'http://localhost:8080',
    rewrite: path => path.replace(/^\/api/, ''),
  },
}

export default defineConfig({
  plugins: [vue()],
  server: { proxy },
  preview: { proxy },
})
