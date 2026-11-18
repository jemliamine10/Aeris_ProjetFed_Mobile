import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_URL, request } from "./api";

/**
 * Opens a PDF rendered by the API (ordonnance, compte rendu, fiche). The request is
 * authenticated through the normal client (so an expired token is refreshed first),
 * then the file is written to the app cache and handed to the system share sheet.
 */
export async function openPdf(path: string, filename: string) {
  if (Platform.OS === "web") {
    const res = await request(path);
    const url = URL.createObjectURL(await res.blob());
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }
  const res = await request(path);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const target = `${FileSystem.cacheDirectory ?? ""}${filename}`;
  await FileSystem.writeAsStringAsync(target, toBase64(bytes), { encoding: FileSystem.EncodingType.Base64 });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(target, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: filename });
}

export const pdfPath = {
  patientVisit: (releaseId: number) => `patient/me/records/${releaseId}/visit.pdf`,
  patientPrescription: (id: number) => `patient/me/prescriptions/${id}/prescription.pdf`,
  healthSummary: () => "patient/me/health-summary.pdf",
  doctorVisit: (encounterId: number) => `doctor/me/encounters/${encounterId}/visit.pdf`,
  doctorPrescription: (id: number) => `doctor/me/prescriptions/${id}/prescription.pdf`,
  fiche: (patientId: number) => `doctor/me/patients/${patientId}/fiche.pdf`,
};

export const apiBase = API_URL;

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function toBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!, b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)] + (b === undefined ? "=" : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]) + (c === undefined ? "=" : B64[c & 63]);
  }
  return out;
}
