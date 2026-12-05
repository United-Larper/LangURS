"use client";

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  needsOcr: boolean;
  imageDataUrl?: string;
}

export async function extractPdfPageOne(file: File): Promise<PdfExtractionResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const page = await pdf.getPage(1);
  const textContent = await page.getTextContent();

  const rawText = textContent.items
    .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (rawText.length >= 30) {
    return {
      text: rawText,
      pageCount,
      needsOcr: false,
    };
  }

  // Scanned PDF page: render page 1 to a crisp canvas JPEG for OCR.
  const baseViewport = page.getViewport({ scale: 1 });
  const targetScale = Math.min(2.2, Math.max(1.2, 1400 / Math.max(baseViewport.width, 1)));
  const viewport = page.getViewport({ scale: targetScale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas for scanned PDF rendering.");
  }

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  const imageDataUrl = canvas.toDataURL("image/jpeg", 0.9);

  return {
    text: rawText,
    pageCount,
    needsOcr: true,
    imageDataUrl,
  };
}

export async function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 1600,
): Promise<{ dataUrl: string; mimeType: "image/jpeg" | "image/png" | "image/webp" }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image file."));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable for image preprocessing.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    return { dataUrl, mimeType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function runBrowserOcr(
  imageDataUrl: string,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const tesseract = await import("tesseract.js");
  const worker = await tesseract.createWorker("eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text" && typeof message.progress === "number") {
        onProgress?.(Math.round(message.progress * 100));
      }
    },
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(imageDataUrl);
    return text.replace(/\n{3,}/g, "\n\n").trim();
  } finally {
    await worker.terminate();
  }
}
