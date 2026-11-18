/** Response shapes of the AERIS Spring API, mirrored from the web client (lib/*-api.ts). */

export type Account = {
  id: number; email: string; display_name: string; role: string; phone: string | null; has_avatar: boolean | number;
  birth_date: string | null; preferred_language: string | null; emergency_contact_name: string | null; emergency_contact_phone: string | null;
  city: string | null; professional_title: string | null; license_number: string | null; accepting_requests: boolean | number | null;
  clinic_name: string | null; clinic_city: string | null; public_bio: string | null; languages: string | null; location_label: string | null; specialty: string | null;
};

export type EncounterRow = {
  id: number; patient_id: number; patient_name: string; birth_date: string | null; occurred_at: string; follow_up_at: string | null;
  visit_type: string; status: string; chief_complaint: string; last_event_at: string | null; vitals_count: number; latest_spo2: number | null;
};

export type VitalRow = { id: number; observed_at: string; type: string; numeric_value: number; unit: string; source: string };
export type NoteRow = { id: number; author: string; body: string; status: string; version: number; created_at: string };
export type ContextRow = { id: number; category: string; label: string; detail: string | null; status: string; entered_by_role: string; version: number; recorded_at: string };
export type EventRow = { id: number; event_type: string; label: string | null; happened_at: string; actor_name: string | null };
export type DiagnosisRow = { id: number; description: string; code_system: string | null; code: string | null; status: string; released_at: string | null; version: number; created_at: string };
export type PrescriptionRow = {
  id: number; status: string; signed_at: string | null; released_at: string | null; version: number; item_name: string;
  dose_text: string | null; route_text: string | null; frequency_text: string | null; duration_text: string | null; instructions: string | null;
};
export type MediaRow = { id: number; original_name: string | null; content_type: string; file_size_bytes: number; note: string | null; created_at: string; view_position?: string | null; kind?: string };
export type ReleaseRow = { id: number; summary_text: string; findings_text: string | null; next_steps_text: string | null; warning_signs_text: string | null; released_at: string; released_by: string };

export type EncounterChart = {
  id: number; patient_id: number; visit_type: string; status: string; chief_complaint: string; plan_text: string | null; follow_up_at: string | null;
  occurred_at: string; version: number; patient_name: string; birth_date: string | null;
  vitals: VitalRow[]; notes: NoteRow[]; diagnoses: DiagnosisRow[]; prescriptions: PrescriptionRow[]; imaging: MediaRow[]; audio: MediaRow[];
  patientContext: ContextRow[]; events: EventRow[]; release?: ReleaseRow | null;
};

export type WorklistKind = "PRESCRIPTION_UNSIGNED" | "DIAGNOSIS_WORKING" | "SUMMARY_NOT_SHARED" | "VITALS_STALE" | "MESSAGE_UNREAD" | "REFILL_REQUESTED" | "APPOINTMENT_REQUESTED";
export type WorklistItem = { kind: WorklistKind; ref: number; encounter_id: number | null; patient_name: string; label: string; since: string | null };
export type Worklist = { total: number; counts: Partial<Record<WorklistKind, number>>; items: WorklistItem[] };

export type RosterRow = { id: number; display_name: string; birth_date: string | null; phone: string | null; preferred_language: string | null };
export type Fiche = {
  id: number; display_name: string; email: string; birth_date: string | null; phone: string | null; preferred_language: string | null;
  emergency_contact_name: string | null; emergency_contact_phone: string | null; context: ContextRow[];
  encounters: { id: number; visit_type: string; status: string; chief_complaint: string; occurred_at: string }[];
};

export type ThreadSummary = {
  id: number; subject: string; status: "OPEN" | "CLOSED"; encounter_id: number | null; patient_id: number; patient_name: string;
  doctor_id: number; doctor_name: string; created_at: string; last_message_at: string; unread: number; last_message: string | null;
  last_sender_role: "PATIENT" | "DOCTOR" | null;
};
export type MessageRow = { id: number; sender_role: "PATIENT" | "DOCTOR"; sender_name: string; body: string; attachment_kind: string | null; created_at: string; read_at: string | null };
export type ThreadDetail = Omit<ThreadSummary, "unread"> & { messages: MessageRow[] };

export type NotificationItem = { id: number; kind: string; title: string; body: string | null; unread: number; created_at: string };
export type NotificationBox = { unreadCount: number; items: NotificationItem[] };

export type DoctorAppointmentRow = {
  id: number; patient_id: number; patient_name: string; slot_id: number; starts_at_utc: string; ends_at_utc: string; status: string;
  reason: string | null; clinician_note: string | null; proposed_at_utc: string | null; updated_at: string;
};
export type PatientAppointmentRow = {
  id: number; doctor_id: number; doctor_name: string; slot_id: number; starts_at_utc: string; ends_at_utc: string; status: string;
  reason: string | null; clinician_note: string | null; proposed_at_utc: string | null; updated_at: string;
};
export type DaySlot = { id: number; starts_at_utc: string; ends_at_utc: string; state: string; booked_status: string | null; booked_patient: string | null };
export type DaySlots = { date: string; slots: DaySlot[] };

export type RefillRow = { id: number; medication_name: string; note: string | null; status: string; decision_note: string | null; decided_at: string | null; created_at: string; doctor_name?: string; patient_name?: string };

export type TimelineKind = "VISIT_SUMMARY" | "DIAGNOSIS" | "PRESCRIPTION" | "APPOINTMENT" | "REFILL" | "SYMPTOM_GUIDE" | "CONVERSATION";
export type TimelineItem = { kind: TimelineKind; ref: number; encounter_id: number | null; label: string; detail: string | null; at: string };

export type PatientRecords = {
  summaries: {
    release_id: number; encounter_id: number; summary_text: string; findings_text: string | null; next_steps_text: string | null;
    warning_signs_text: string | null; released_at: string; visit_at: string; visit_type: string; follow_up_at: string | null; clinician: string;
  }[];
  diagnoses: { description: string; code_system: string | null; code: string | null; encounter_id: number; released_at: string | null; created_at: string }[];
  prescriptions: { id: number; encounter_id: number; item_name: string; dose_text: string | null; route_text: string | null; frequency_text: string | null; duration_text: string | null; instructions: string | null; signed_at: string }[];
};

export type CareTeamMember = { id: number; display_name: string; specialty: string | null; location_label: string | null };
export type DirectoryDoctor = {
  id: number; name: string; specialty: string; public_bio: string | null; languages: string | null; location_label: string | null;
  clinic_name: string | null; city: string | null; accepting_requests: boolean; rating_average: number | null; rating_total: number | null;
  next_available?: string | null; open_week?: number;
};
export type DoctorDetails = DirectoryDoctor & { reviews: { stars: number; author_label: string; comment: string; created_at: string }[]; slots: { id: number; starts_at_utc: string; ends_at_utc: string }[] };
