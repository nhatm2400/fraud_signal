// Web và API chạy chung một địa chỉ (Caddy chuyển /api tới FastAPI). Chỉ đặt VITE_APP_URL khi API ở chỗ khác.
export const APP_URL: string = import.meta.env.VITE_APP_URL ?? "";
