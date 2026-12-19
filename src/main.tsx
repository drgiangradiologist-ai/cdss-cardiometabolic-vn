import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './ui/App'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// PWA: chỉ đăng ký service worker khi chạy qua http(s) và không phải bản 1-file.
// Service worker chỉ cache tài nguyên tĩnh – KHÔNG bao giờ cache/lưu dữ liệu bệnh nhân.
if (!__SINGLE_FILE__ && 'serviceWorker' in navigator && location.protocol.startsWith('http') && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
}
