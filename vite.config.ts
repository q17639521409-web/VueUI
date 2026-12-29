import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteMockServe } from 'vite-plugin-mock'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [
      vue(),
      // 开发期 Mock：VITE_APP_MOCK=false 即可切到真实后端（走 server.proxy），api 层零改动
      viteMockServe({
        mockPath: 'src/mock',
        enable: env.VITE_APP_MOCK === 'true',
        watchFiles: true,
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/assets/styles/variables.scss" as *;`,
        },
      },
    },
    server: {
      // 显式绑定 IPv4 回环，避免只监听 ::1 导致浏览器访问 localhost(127.0.0.1) 被拒
      host: '127.0.0.1',
      port: 5173,
      // 真实后端联调（VITE_APP_MOCK=false 时生效）：后期接微服务时按路径逐条分发
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:19103',
          changeOrigin: true,
        },
        // SanTask 工具服务（http://127.0.0.1:19192）：去掉 /santask-api 前缀后转发到 /api/*
        '/santask-api': {
          target: 'http://127.0.0.1:19192',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/santask-api/, ''),
        },
        // '/api/auth': { target: 'http://localhost:5001', changeOrigin: true },
        // '/api/order': { target: 'http://localhost:5002', changeOrigin: true },
        // '/api/report': { target: 'http://localhost:5003', changeOrigin: true },
      },
    },
  }
})
