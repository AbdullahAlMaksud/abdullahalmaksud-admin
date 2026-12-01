import React from "react";
import { pdf } from "@react-pdf/renderer";
import type { CvDocument } from "@/lib/api/cv";
import { resolveAssetUrl } from "@/lib/asset-url";
import {
  CvPdfDocument,
  cvUsesBengali,
  registerCvFonts,
} from "./cv-pdf-document";

async function photoAsPng(path: string) {
  const response = await fetch(resolveAssetUrl(path), { credentials: "omit" });
  if (!response.ok) throw new Error("Could not load the CV photo");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(
      1,
      900 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the CV photo");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateCvPdf(cv: CvDocument) {
  if (cvUsesBengali(cv)) registerCvFonts();
  const photoSource =
    cv.layout.showPhoto && cv.profile.photoPath
      ? await photoAsPng(cv.profile.photoPath)
      : undefined;
  return pdf(<CvPdfDocument cv={cv} photoSource={photoSource} />).toBlob();
}
