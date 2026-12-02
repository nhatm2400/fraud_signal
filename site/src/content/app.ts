// Bản chạy thật (FastAPI trên Lightsail): AI, bảng Hậu trường, chi phí. Chạy local thì đặt VITE_APP_URL.
export const APP_URL: string =
  import.meta.env.VITE_APP_URL || "https://fraudsignal.duckdns.org";
