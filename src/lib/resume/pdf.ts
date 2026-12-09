import { extractText } from "unpdf";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ExtractedResumePdf {
  text: string;
  pageCount: number;
}

export async function validateAndExtractPdf(file: File): Promise<ExtractedResumePdf> {
  if (!file) {
    throw new Error("No file provided.");
  }

  const isPdfMime =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdfMime) {
    throw new Error("Only PDF files are supported.");
  }

  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    throw new Error("Resume file must be larger than 0 bytes and under 5 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  // Verify PDF magic header (%PDF-)
  const header = String.fromCharCode(
    bytes[0] ?? 0,
    bytes[1] ?? 0,
    bytes[2] ?? 0,
    bytes[3] ?? 0,
    bytes[4] ?? 0
  );
  if (header !== "%PDF-") {
    throw new Error("The uploaded file is not a valid PDF document.");
  }

  const parsed = await extractText(bytes, { mergePages: true });
  const cleanedText = (parsed.text || "")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleanedText.length < 40) {
    throw new Error(
      "Could not extract readable text from this PDF. Please upload a text-based PDF rather than a scanned image."
    );
  }

  return {
    text: cleanedText.slice(0, 30000),
    pageCount: parsed.totalPages || 1,
  };
}
