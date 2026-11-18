/** Display helpers. API timestamps are UTC and sometimes arrive without a zone designator. */

export function parseUtc(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function relative(iso: string | null | undefined): string {
  const d = parseUtc(iso);
  if (!d) return "—";
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 0) return dateTime(iso);
  if (min < 1) return "à l’instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? "hier" : `il y a ${days} j`;
}

export const dateLong = (iso: string | null | undefined) =>
  parseUtc(iso)?.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) ?? "—";
export const dateShort = (iso: string | null | undefined) =>
  parseUtc(iso)?.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) ?? "—";
export const time = (iso: string | null | undefined) =>
  parseUtc(iso)?.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) ?? "—";
export const dateTime = (iso: string | null | undefined) => {
  const d = parseUtc(iso);
  return d ? `${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${time(iso)}` : "—";
};

export function age(birth: string | null | undefined): string {
  if (!birth) return "";
  const b = new Date(birth);
  if (Number.isNaN(b.getTime())) return "";
  return `${Math.floor((Date.now() - b.getTime()) / (365.25 * 86400000))} ans`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "·";
  return name.replace(/^(Dr\.?|Pr\.?)\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");
}

export function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Bonne nuit" : h < 18 ? "Bonjour" : "Bonsoir";
}

export const ENCOUNTER_STATUS: Record<string, { label: string; tone: Tone }> = {
  OPEN: { label: "À revoir", tone: "amber" },
  REVIEWING: { label: "En cours de revue", tone: "sky" },
  DECIDED: { label: "Revue terminée", tone: "green" },
  CLOSED: { label: "Clôturée", tone: "neutral" },
};
export const NEXT_STATUS: Record<string, { to: string; label: string }[]> = {
  OPEN: [{ to: "REVIEWING", label: "Commencer la revue" }],
  REVIEWING: [{ to: "DECIDED", label: "Marquer comme revue" }, { to: "OPEN", label: "Remettre à revoir" }],
  DECIDED: [{ to: "CLOSED", label: "Clôturer" }, { to: "REVIEWING", label: "Rouvrir la revue" }],
  CLOSED: [{ to: "REVIEWING", label: "Rouvrir" }],
};
export const VISIT_TYPE: Record<string, string> = { EMERGENCY: "Urgence", FOLLOW_UP: "Suivi", CONSULTATION: "Consultation" };

export const APPOINTMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Demandé", tone: "amber" },
  CONFIRMED: { label: "Confirmé", tone: "green" },
  RESCHEDULE_PROPOSED: { label: "Nouvel horaire proposé", tone: "sky" },
  DECLINED: { label: "Refusé", tone: "coral" },
  CANCELED: { label: "Annulé", tone: "neutral" },
  COMPLETED: { label: "Terminé", tone: "neutral" },
};

export const PRESCRIPTION_STATUS: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: "Brouillon", tone: "amber" },
  SIGNED: { label: "Signée", tone: "green" },
  VOID: { label: "Annulée", tone: "neutral" },
  VOIDED: { label: "Annulée", tone: "neutral" },
};

export const REFILL_STATUS: Record<string, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Demandé", tone: "amber" },
  APPROVED: { label: "Approuvé", tone: "green" },
  DENIED: { label: "Refusé", tone: "coral" },
  FULFILLED: { label: "Délivré", tone: "neutral" },
};

export const WORKLIST_LABEL: Record<string, string> = {
  PRESCRIPTION_UNSIGNED: "Ordonnance à signer",
  DIAGNOSIS_WORKING: "Diagnostic provisoire",
  SUMMARY_NOT_SHARED: "Compte rendu non partagé",
  VITALS_STALE: "Constantes de plus de 6 h",
  MESSAGE_UNREAD: "Message non lu",
  REFILL_REQUESTED: "Demande de renouvellement",
  APPOINTMENT_REQUESTED: "Demande de rendez-vous",
};

export const VITAL: Record<string, { label: string; unit: string }> = {
  SPO2: { label: "SpO₂", unit: "%" },
  HEART_RATE: { label: "Fréq. cardiaque", unit: "bpm" },
  RESP_RATE: { label: "Fréq. respiratoire", unit: "/min" },
  TEMPERATURE: { label: "Température", unit: "°C" },
  BP_SYSTOLIC: { label: "PA systolique", unit: "mmHg" },
  BP_DIASTOLIC: { label: "PA diastolique", unit: "mmHg" },
  WEIGHT: { label: "Poids", unit: "kg" },
};

export const CONTEXT_LABEL: Record<string, string> = {
  ALLERGY: "Allergie", MEDICATION: "Traitement", CONDITION: "Antécédent", SURGERY_HISTORY: "Chirurgie",
  FAMILY_HISTORY: "Antécédent familial", SMOKING: "Tabac", QUESTION: "Question", CONCERN: "Préoccupation",
};

export const TIMELINE_LABEL: Record<string, string> = {
  VISIT_SUMMARY: "Compte rendu de visite", DIAGNOSIS: "Diagnostic partagé", PRESCRIPTION: "Ordonnance",
  APPOINTMENT: "Rendez-vous", REFILL: "Renouvellement", SYMPTOM_GUIDE: "Guide des symptômes", CONVERSATION: "Conversation",
};

/** Transparent, documented rule on SpO₂ (same as the web triage queue) — never a model score. */
export function spo2Level(v: number | null): { label: string; tone: Tone } | null {
  if (v == null) return null;
  if (v <= 90) return { label: "Élevée", tone: "coral" };
  if (v <= 94) return { label: "Modérée", tone: "amber" };
  return { label: "Faible", tone: "green" };
}

export type Tone = "amber" | "coral" | "green" | "sky" | "teal" | "neutral";
