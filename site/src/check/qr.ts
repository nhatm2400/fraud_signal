declare global {
  interface Window {
    jsQR?: (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null;
  }
}

// Giải mã ảnh QR ngay trên trình duyệt, chỉ gửi chuỗi QR lên máy chủ. Thư viện chỉ tải khi cần.
function loadJsQR(): Promise<void> {
  if (window.jsQR) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "/vendor/jsQR.js";
    s.onload = () => ok();
    s.onerror = () => fail(new Error("Không tải được bộ đọc QR"));
    document.head.appendChild(s);
  });
}

export async function readQr(file: File): Promise<string | null> {
  await loadJsQR();
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * scale;
    c.height = img.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return window.jsQR!(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data ?? null;
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
