"use client";

/**
 * Compresses a camera/gallery image client-side so maths equations remain
 * razor-sharp (~1600px max edge) while uploading quickly on mobile networks.
 */
export async function compressImageForUpload(file: File): Promise<{
  file: File;
  previewUrl: string;
}> {
  if (!file.type.startsWith("image/")) {
    throw new Error("कृपया केवल फोटो फ़ाइल चुनें।");
  }

  // Skip canvas re-encode if already small (< 450 KB) and standard web type
  if (
    file.size < 450 * 1024 &&
    (file.type === "image/jpeg" ||
      file.type === "image/png" ||
      file.type === "image/webp")
  ) {
    const previewUrl = URL.createObjectURL(file);
    return { file, previewUrl };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const MAX_EDGE = 1600;
        let { width, height } = img;
        if (width > MAX_EDGE || height > MAX_EDGE) {
          if (width >= height) {
            height = Math.round(height * (MAX_EDGE / width));
            width = MAX_EDGE;
          } else {
            width = Math.round(width * (MAX_EDGE / height));
            height = MAX_EDGE;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ file, previewUrl: URL.createObjectURL(file) });
          return;
        }
        // White background preserves clean contrast for dark ink on transparent PNGs
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({ file, previewUrl: URL.createObjectURL(file) });
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
            const compressed = new File([blob], `${baseName}.jpg`, {
              type: "image/jpeg",
            });
            resolve({
              file: compressed,
              previewUrl: URL.createObjectURL(compressed),
            });
          },
          "image/jpeg",
          0.84
        );
      };
      img.onerror = () => reject(new Error("फोटो प्रोसेस नहीं हो सकी।"));
      img.src = String(event.target?.result || "");
    };
    reader.onerror = () => reject(new Error("फोटो पढ़ी नहीं जा सकी।"));
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
