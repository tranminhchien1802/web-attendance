export async function readQrImage(file: File): Promise<string | null> {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Ảnh vượt quá 15 MB. Hãy chọn ảnh nhỏ hơn.");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("Không mở được ảnh. Hãy thử ảnh JPG hoặc PNG.");
    }

    const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Trình duyệt không thể đọc ảnh này.");

    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    const { default: decode } = await import("jsqr");
    return decode(data, width, height)?.data ?? null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
