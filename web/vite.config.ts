import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // .env nằm ở gốc repo, dùng chung với server; root của Vite là web/ nên phải chỉ ra
  envDir: '..',
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
