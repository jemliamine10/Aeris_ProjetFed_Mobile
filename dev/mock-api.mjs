// DEV ONLY — a stand-in for the AERIS Spring API when MySQL is not available.
// Same paths, same JSON shapes, synthetic data, everything in memory. Never use it in production.
//   node dev/mock-api.mjs            -> http://127.0.0.1:8088/api/v1/...
// Accounts (local only): docteur@aeris.local / AerisMobile2026!   patient@aeris.local / AerisMobile2026!
import http from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT ?? 8088);
const PASSWORD = "AerisMobile2026!";
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const H = 3600e3, D = 24 * H;
const day0 = new Date(); day0.setHours(0, 0, 0, 0);

const users = {
  1: { id: 1, email: "docteur@aeris.local", display_name: "Dr Sarah Benali", role: "DOCTOR", phone: "+33 1 42 00 00 01", has_avatar: false, birth_date: null, preferred_language: "Français", emergency_contact_name: null, emergency_contact_phone: null, city: "Paris", professional_title: "Pneumologue", license_number: "10101234567", accepting_requests: true, clinic_name: "Centre respiratoire Lumière", clinic_city: "Paris", public_bio: "Pneumologue, suivi des pathologies respiratoires aiguës et chroniques.", languages: "Français, Anglais, Arabe", location_label: "Paris 11e", specialty: "Pneumologie" },
  2: { id: 2, email: "patient@aeris.local", display_name: "Amine Haddad", role: "PATIENT", phone: "+33 6 12 34 56 78", has_avatar: false, birth_date: "1988-04-12", preferred_language: "Français", emergency_contact_name: "Leïla Haddad", emergency_contact_phone: "+33 6 98 76 54 32", city: "Paris", professional_title: null, license_number: null, accepting_requests: null, clinic_name: null, clinic_city: null, public_bio: null, languages: null, location_label: null, specialty: null },
};
const tokens = new Map(); // access -> userId
const refreshes = new Map(); // refresh -> userId

const patients = [
  { id: 2, display_name: "Amine Haddad", birth_date: "1988-04-12", phone: "+33 6 12 34 56 78", preferred_language: "Français", email: "patient@aeris.local" },
  { id: 3, display_name: "Claire Martin", birth_date: "1956-09-03", phone: "+33 6 22 33 44 55", preferred_language: "Français", email: "claire.martin@exemple.fr" },
  { id: 4, display_name: "Youssef Amrani", birth_date: "1972-01-22", phone: "+33 7 11 22 33 44", preferred_language: "Français", email: "y.amrani@exemple.fr" },
  { id: 5, display_name: "Inès Moreau", birth_date: "2001-06-17", phone: null, preferred_language: "Anglais", email: "ines.moreau@exemple.fr" },
];
const pname = (id) => patients.find(p => p.id === id)?.display_name ?? "Patient";
let seq = 1000;
const nextId = () => ++seq;

const encounters = [
  mkEnc(101, 3, "EMERGENCY", "OPEN", "Dyspnée aiguë et toux productive depuis 48 h", now - 2 * H, 89),
  mkEnc(102, 2, "FOLLOW_UP", "REVIEWING", "Suivi d’asthme, gêne nocturne", now - 5 * H, 95),
  mkEnc(103, 4, "CONSULTATION", "OPEN", "Fièvre à 38,7 °C et douleur thoracique", now - 26 * H, 93),
  mkEnc(104, 5, "CONSULTATION", "DECIDED", "Toux sèche persistante depuis 3 semaines", now - 3 * D, 98),
  mkEnc(105, 2, "CONSULTATION", "CLOSED", "Bilan respiratoire annuel", now - 40 * D, 97),
];
function mkEnc(id, patientId, type, status, complaint, at, spo2) {
  const p = patients.find(x => x.id === patientId);
  return {
    id, patient_id: patientId, visit_type: type, status, chief_complaint: complaint, plan_text: status === "DECIDED" ? "Spirométrie dans 15 jours." : null,
    follow_up_at: null, occurred_at: iso(at), version: 1, patient_name: p.display_name, birth_date: p.birth_date,
    vitals: [
      { id: nextId(), observed_at: iso(at + 10 * 60e3), type: "SPO2", numeric_value: spo2, unit: "%", source: "NURSE" },
      { id: nextId(), observed_at: iso(at + 10 * 60e3), type: "HEART_RATE", numeric_value: spo2 < 92 ? 112 : 84, unit: "bpm", source: "NURSE" },
      { id: nextId(), observed_at: iso(at + 10 * 60e3), type: "RESP_RATE", numeric_value: spo2 < 92 ? 26 : 17, unit: "/min", source: "NURSE" },
      { id: nextId(), observed_at: iso(at + 12 * 60e3), type: "TEMPERATURE", numeric_value: id === 103 ? 38.7 : 37.2, unit: "C", source: "NURSE" },
    ],
    notes: [{ id: nextId(), author: "Inf. Julie Robert", body: "Patient installé, constantes prises. Toux productive, pas de douleur thoracique au repos.", status: "FINAL", version: 1, created_at: iso(at + 15 * 60e3) }],
    diagnoses: status === "DECIDED" || status === "CLOSED" ? [{ id: nextId(), description: "Toux post-infectieuse", code_system: "ICD-10", code: "R05", status: "CONFIRMED", released_at: iso(at + 2 * H), version: 1, created_at: iso(at + H) }] : [],
    prescriptions: id === 102 ? [{ id: 501, status: "SIGNED", signed_at: iso(at + H), released_at: iso(at + H), version: 1, item_name: "Salbutamol 100 µg", dose_text: "2 bouffées", route_text: "inhalée", frequency_text: "si gêne", duration_text: "3 mois", instructions: null },
      { id: 502, status: "DRAFT", signed_at: null, released_at: null, version: 1, item_name: "Budésonide 200 µg", dose_text: "1 bouffée", route_text: "inhalée", frequency_text: "matin et soir", duration_text: "3 mois", instructions: null }] : [],
    imaging: [], audio: [],
    patientContext: patientId === 3 ? [{ id: nextId(), category: "ALLERGY", label: "Pénicilline", detail: "Éruption cutanée", status: "ACTIVE", entered_by_role: "PATIENT", version: 1, recorded_at: iso(now - 90 * D) },
      { id: nextId(), category: "CONDITION", label: "BPCO stade 2", detail: null, status: "ACTIVE", entered_by_role: "DOCTOR", version: 1, recorded_at: iso(now - 400 * D) }]
      : [{ id: nextId(), category: "CONDITION", label: "Asthme", detail: "Depuis l’enfance", status: "ACTIVE", entered_by_role: "PATIENT", version: 1, recorded_at: iso(now - 200 * D) }],
    events: [{ id: nextId(), event_type: "ENCOUNTER_CREATED", label: "Consultation ouverte", happened_at: iso(at), actor_name: "Inf. Julie Robert" },
      { id: nextId(), event_type: "VITALS_ADDED", label: "Constantes enregistrées", happened_at: iso(at + 10 * 60e3), actor_name: "Inf. Julie Robert" }],
    release: status === "CLOSED" ? { id: 701, summary_text: "Bilan respiratoire normal. Poursuivez votre traitement de fond.", findings_text: "Auscultation claire, SpO₂ 97 %.", next_steps_text: "Prochain bilan dans un an.", warning_signs_text: "Essoufflement au repos, lèvres bleutées.", released_at: iso(now - 39 * D), released_by: "Dr Sarah Benali" } : null,
  };
}
const encRow = (e) => ({ id: e.id, patient_id: e.patient_id, patient_name: e.patient_name, birth_date: e.birth_date, occurred_at: e.occurred_at, follow_up_at: e.follow_up_at, visit_type: e.visit_type, status: e.status, chief_complaint: e.chief_complaint, last_event_at: e.events.at(-1)?.happened_at ?? null, vitals_count: e.vitals.length, latest_spo2: [...e.vitals].filter(v => v.type === "SPO2").sort((a, b) => b.observed_at.localeCompare(a.observed_at))[0]?.numeric_value ?? null });

// Slots for the next 14 days, 09:00–12:00 every 30 min, weekdays.
const slots = [];
for (let d = 0; d < 14; d++) {
  const base = new Date(day0.getTime() + d * D);
  if (base.getDay() === 0 || base.getDay() === 6) continue;
  for (let m = 9 * 60; m < 12 * 60; m += 30) {
    const s = new Date(base); s.setMinutes(m);
    slots.push({ id: nextId(), starts_at_utc: s.toISOString(), ends_at_utc: new Date(s.getTime() + 30 * 60e3).toISOString(), state: (d + m) % 7 === 0 ? "BLOCKED" : "OPEN", booked: null });
  }
}
const appointments = [];
function book(slotIdx, patientId, status, reason) {
  const s = slots[slotIdx]; if (!s) return;
  const a = { id: nextId(), patient_id: patientId, patient_name: pname(patientId), doctor_id: 1, doctor_name: "Dr Sarah Benali", slot_id: s.id, starts_at_utc: s.starts_at_utc, ends_at_utc: s.ends_at_utc, status, reason, clinician_note: null, proposed_at_utc: null, updated_at: iso(now) };
  s.booked = a; appointments.push(a);
}
const future = slots.findIndex(s => new Date(s.starts_at_utc).getTime() > now + 12 * H);
book(future + 1, 2, "CONFIRMED", "Contrôle de l’asthme"); book(future + 3, 3, "REQUESTED", "Essoufflement à l’effort"); book(future + 8, 4, "REQUESTED", "Résultats de radio"); book(future + 12, 5, "CONFIRMED", "Toux persistante");

const threads = [
  { id: 801, subject: "Question sur mon inhalateur", status: "OPEN", encounter_id: 102, patient_id: 2, doctor_id: 1, created_at: iso(now - 30 * H),
    messages: [{ id: nextId(), sender_role: "PATIENT", sender_name: "Amine Haddad", body: "Bonjour docteur, dois-je prendre le Budésonide même quand je n’ai pas de gêne ?", attachment_kind: null, created_at: iso(now - 30 * H), read_at: iso(now - 29 * H) },
      { id: nextId(), sender_role: "DOCTOR", sender_name: "Dr Sarah Benali", body: "Bonjour, oui : c’est un traitement de fond, à prendre matin et soir même sans symptôme.", attachment_kind: null, created_at: iso(now - 28 * H), read_at: iso(now - 20 * H) },
      { id: nextId(), sender_role: "PATIENT", sender_name: "Amine Haddad", body: "Merci beaucoup, c’est plus clair.", attachment_kind: null, created_at: iso(now - 40 * 60e3), read_at: null }] },
  { id: 802, subject: "Fièvre depuis hier", status: "OPEN", encounter_id: 103, patient_id: 4, doctor_id: 1, created_at: iso(now - 3 * H),
    messages: [{ id: nextId(), sender_role: "PATIENT", sender_name: "Youssef Amrani", body: "J’ai encore 38,5 ce matin malgré le paracétamol.", attachment_kind: null, created_at: iso(now - 3 * H), read_at: null }] },
];
const threadSummary = (t, role) => {
  const last = t.messages.at(-1);
  const other = role === "DOCTOR" ? "PATIENT" : "DOCTOR";
  return { id: t.id, subject: t.subject, status: t.status, encounter_id: t.encounter_id, patient_id: t.patient_id, patient_name: pname(t.patient_id), doctor_id: 1, doctor_name: "Dr Sarah Benali",
    created_at: t.created_at, last_message_at: last?.created_at ?? t.created_at, unread: t.messages.filter(m => m.sender_role === other && !m.read_at).length, last_message: last?.body ?? null, last_sender_role: last?.sender_role ?? null };
};

const refills = [{ id: 901, medication_name: "Salbutamol 100 µg", note: "Il me reste un flacon presque vide.", status: "REQUESTED", decision_note: null, decided_at: null, created_at: iso(now - 6 * H), doctor_name: "Dr Sarah Benali", patient_name: "Amine Haddad", patient_id: 2 }];
const notifications = {
  DOCTOR: [{ id: 1, kind: "APPOINTMENT", title: "Nouvelle demande de rendez-vous", body: "Claire Martin demande un créneau.", unread: 1, created_at: iso(now - 50 * 60e3) },
    { id: 2, kind: "MESSAGE", title: "Nouveau message", body: "Youssef Amrani vous a écrit.", unread: 1, created_at: iso(now - 3 * H) },
    { id: 3, kind: "REFILL", title: "Demande de renouvellement", body: "Amine Haddad · Salbutamol 100 µg", unread: 0, created_at: iso(now - 6 * H) }],
  PATIENT: [{ id: 11, kind: "MESSAGE", title: "Réponse de Dr Sarah Benali", body: "Votre médecin a répondu à votre question.", unread: 1, created_at: iso(now - 28 * H) },
    { id: 12, kind: "APPOINTMENT", title: "Rendez-vous confirmé", body: "Contrôle de l’asthme", unread: 0, created_at: iso(now - 2 * D) }],
};

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj 4 0 obj<</Length 60>>stream\nBT /F1 18 Tf 60 780 Td (AERIS - document de demonstration) Tj ET\nendstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");

function session(userId) {
  const access = randomUUID(), refresh = randomUUID();
  tokens.set(access, userId); refreshes.set(refresh, userId);
  const u = users[userId];
  return { accessToken: access, refreshToken: refresh, expiresIn: 900, user: { id: u.id, email: u.email, displayName: u.display_name, role: u.role } };
}

async function body(req) {
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if ((req.headers["content-type"] ?? "").includes("application/json")) { try { return JSON.parse(raw || "{}"); } catch { return {}; } }
  return {};
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, "http://x");
  const path = url.pathname.replace(/^\/api\/v1\//, "");
  const send = (status, data) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(data === undefined ? "" : JSON.stringify(data)); };
  const pdf = () => { res.writeHead(200, { "Content-Type": "application/pdf" }); res.end(PDF); };
  const b = await body(req);
  const m = (re, method = "GET") => req.method === method && path.match(re);
  let g;

  // auth
  if (m(/^auth\/login$/, "POST")) {
    const u = Object.values(users).find(x => x.email === String(b.email ?? "").toLowerCase());
    if (!u || b.password !== PASSWORD) return send(401, { error: "Invalid email or password" });
    return send(200, session(u.id));
  }
  if (m(/^auth\/refresh$/, "POST")) { const id = refreshes.get(b.refreshToken); if (!id) return send(401, { error: "Session expired" }); refreshes.delete(b.refreshToken); return send(200, session(id)); }
  if (m(/^auth\/logout$/, "POST")) { refreshes.delete(b.refreshToken); return send(200, { ok: true }); }

  const uid = tokens.get((req.headers.authorization ?? "").replace(/^Bearer /, ""));
  if (!uid) return send(401, { error: "Sign in required" });
  const me = users[uid];
  const R = me.role;
  if (m(/^account\/me$/)) return send(200, me);
  if (m(/^account\/me$/, "PATCH")) {
    const map = { displayName: "display_name", phone: "phone", preferredLanguage: "preferred_language", emergencyContactName: "emergency_contact_name", emergencyContactPhone: "emergency_contact_phone", city: "city", professionalTitle: "professional_title", clinicName: "clinic_name", languages: "languages", publicBio: "public_bio", locationLabel: "location_label", licenseNumber: "license_number" };
    for (const [k, v] of Object.entries(b)) if (map[k]) me[map[k]] = v;
    return send(200, me);
  }
  const role = path.split("/")[0];
  if (role === "doctor" && R !== "DOCTOR") return send(403, { error: "Forbidden" });
  if (role === "patient" && R !== "PATIENT") return send(403, { error: "Forbidden" });

  // notifications (both)
  if (m(/^(doctor|patient)\/me\/notifications$/)) { const items = notifications[R]; return send(200, { unreadCount: items.filter(n => n.unread).length, items }); }
  if ((g = m(/^(doctor|patient)\/me\/notifications\/(\d+)\/read$/, "PATCH"))) { const n = notifications[R].find(x => x.id === Number(g[2])); if (n) n.unread = 0; return send(200, { ok: true }); }
  if (m(/^(doctor|patient)\/me\/notifications\/read-all$/, "POST")) { notifications[R].forEach(n => { n.unread = 0; }); return send(200, { ok: true }); }

  // threads (both)
  const mine = (t) => R === "DOCTOR" ? true : t.patient_id === uid;
  if (m(/^(doctor|patient)\/me\/threads$/)) return send(200, threads.filter(mine).map(t => threadSummary(t, R)).sort((a, c) => c.last_message_at.localeCompare(a.last_message_at)));
  if (m(/^(doctor|patient)\/me\/threads$/, "POST")) {
    const t = { id: nextId(), subject: b.subject, status: "OPEN", encounter_id: b.encounterId ?? null, patient_id: R === "DOCTOR" ? b.patientId : uid, doctor_id: 1, created_at: iso(Date.now()),
      messages: [{ id: nextId(), sender_role: R, sender_name: me.display_name, body: b.body, attachment_kind: null, created_at: iso(Date.now()), read_at: null }] };
    threads.push(t); return send(200, { id: t.id });
  }
  if ((g = m(/^(doctor|patient)\/me\/threads\/(\d+)$/))) {
    const t = threads.find(x => x.id === Number(g[2]) && mine(x)); if (!t) return send(404, { error: "Not found" });
    t.messages.forEach(x => { if (x.sender_role !== R && !x.read_at) x.read_at = iso(Date.now()); });
    const { unread, ...s } = threadSummary(t, R); void unread; return send(200, { ...s, messages: t.messages });
  }
  if ((g = m(/^doctor\/me\/threads\/(\d+)$/, "PATCH"))) { const t = threads.find(x => x.id === Number(g[1])); if (t) t.status = b.status; return send(200, { id: t?.id, status: t?.status }); }
  if ((g = m(/^(doctor|patient)\/me\/threads\/(\d+)\/messages$/, "POST"))) {
    const t = threads.find(x => x.id === Number(g[2]) && mine(x)); if (!t) return send(404, { error: "Not found" });
    if (t.status === "CLOSED") return send(409, { error: "Conversation clôturée" });
    const msg = { id: nextId(), sender_role: R, sender_name: me.display_name, body: b.body, attachment_kind: null, created_at: iso(Date.now()), read_at: null };
    t.messages.push(msg); return send(200, { id: msg.id });
  }

  // doctor
  if (m(/^doctor\/me\/worklist$/)) {
    const items = [];
    encounters.forEach(e => e.prescriptions.filter(p => p.status === "DRAFT").forEach(p => items.push({ kind: "PRESCRIPTION_UNSIGNED", ref: p.id, encounter_id: e.id, patient_name: e.patient_name, label: p.item_name, since: e.occurred_at })));
    threads.forEach(t => { const s = threadSummary(t, "DOCTOR"); if (s.unread) items.push({ kind: "MESSAGE_UNREAD", ref: t.id, encounter_id: t.encounter_id, patient_name: s.patient_name, label: t.subject, since: s.last_message_at }); });
    refills.filter(r => r.status === "REQUESTED").forEach(r => items.push({ kind: "REFILL_REQUESTED", ref: r.id, encounter_id: null, patient_name: r.patient_name, label: r.medication_name, since: r.created_at }));
    appointments.filter(a => a.status === "REQUESTED").forEach(a => items.push({ kind: "APPOINTMENT_REQUESTED", ref: a.id, encounter_id: null, patient_name: a.patient_name, label: a.reason, since: a.updated_at }));
    const counts = {}; items.forEach(i => { counts[i.kind] = (counts[i.kind] ?? 0) + 1; });
    return send(200, { total: items.length, counts, items });
  }
  if (m(/^doctor\/me\/refills$/)) return send(200, refills);
  if ((g = m(/^doctor\/me\/refills\/(\d+)$/, "PATCH"))) { const r = refills.find(x => x.id === Number(g[1])); if (r) { r.status = b.action === "APPROVE" ? "APPROVED" : b.action === "DENY" ? "DENIED" : "FULFILLED"; r.decided_at = iso(Date.now()); } return send(200, { id: r?.id, status: r?.status }); }
  if (m(/^doctor\/me\/encounters$/)) { const st = url.searchParams.get("status"); return send(200, encounters.filter(e => !st || e.status === st).map(encRow)); }
  if (m(/^doctor\/me\/encounters$/, "POST")) { const e = mkEnc(nextId(), b.patientId, b.visitType, "OPEN", b.chiefComplaint, Date.now(), 97); e.vitals = []; encounters.unshift(e); return send(200, { id: e.id }); }
  const enc = (id) => encounters.find(e => e.id === Number(id));
  const touch = (e, label) => { e.version++; e.events.push({ id: nextId(), event_type: "UPDATE", label, happened_at: iso(Date.now()), actor_name: me.display_name }); };
  if ((g = m(/^doctor\/me\/encounters\/(\d+)$/))) { const e = enc(g[1]); return e ? send(200, e) : send(404, { error: "Not found" }); }
  if ((g = m(/^doctor\/me\/encounters\/(\d+)$/, "PATCH"))) {
    const e = enc(g[1]); if (!e) return send(404, { error: "Not found" });
    if (b.version !== undefined && b.version !== e.version) return send(409, { error: "This encounter changed since you opened it." });
    const next = { OPEN: ["REVIEWING"], REVIEWING: ["OPEN", "DECIDED"], DECIDED: ["REVIEWING", "CLOSED"], CLOSED: ["REVIEWING"] };
    if (b.status && !next[e.status].includes(b.status)) return send(400, { error: "Transition not allowed" });
    if (b.status) { e.status = b.status; touch(e, `Statut : ${b.status}`); }
    return send(200, { id: e.id, status: e.status, version: e.version });
  }
  if ((g = m(/^doctor\/me\/encounters\/(\d+)\/notes$/, "POST"))) { const e = enc(g[1]); e.notes.unshift({ id: nextId(), author: me.display_name, body: b.body, status: "FINAL", version: 1, created_at: iso(Date.now()) }); touch(e, "Note ajoutée"); return send(200, { id: e.notes[0].id }); }
  if ((g = m(/^doctor\/me\/encounters\/(\d+)\/vitals$/, "POST"))) { const e = enc(g[1]); const v = { id: nextId(), observed_at: b.observedAt, type: b.type, numeric_value: b.value, unit: "", source: b.source ?? "MOBILE" }; e.vitals.push(v); touch(e, "Constante ajoutée"); return send(200, { id: v.id }); }
  if ((g = m(/^doctor\/me\/encounters\/(\d+)\/imaging$/, "POST"))) { const e = enc(g[1]); const f = { id: nextId(), original_name: `photo-${e.imaging.length + 1}.jpg`, content_type: "image/jpeg", file_size_bytes: Number(req.headers["content-length"] ?? 0), note: "Mobile", created_at: iso(Date.now()) }; e.imaging.push(f); touch(e, "Pièce jointe ajoutée"); return send(200, { id: f.id, status: "ATTACHED" }); }
  if ((g = m(/^doctor\/me\/encounters\/(\d+)\/release$/, "POST"))) { const e = enc(g[1]); e.release = { id: nextId(), summary_text: b.summary, findings_text: b.findings ?? null, next_steps_text: b.nextSteps ?? null, warning_signs_text: b.warningSigns ?? null, released_at: iso(Date.now()), released_by: me.display_name }; touch(e, "Compte rendu partagé"); return send(200, { id: e.release.id }); }
  if (m(/^doctor\/me\/diagnoses$/, "POST")) { const e = enc(b.encounterId); const d = { id: nextId(), description: b.description, code_system: b.codeSystem, code: b.code, status: b.status ?? "WORKING", released_at: null, version: 1, created_at: iso(Date.now()) }; e.diagnoses.push(d); touch(e, "Diagnostic ajouté"); return send(200, { id: d.id }); }
  if ((g = m(/^doctor\/me\/diagnoses\/(\d+)\/release$/, "POST"))) { for (const e of encounters) for (const d of e.diagnoses) if (d.id === Number(g[1])) d.released_at = iso(Date.now()); return send(200, { released: true }); }
  if (m(/^doctor\/me\/prescriptions$/, "POST")) { const e = enc(b.encounterId); const p = { id: nextId(), status: "DRAFT", signed_at: null, released_at: null, version: 1, item_name: b.itemName, dose_text: null, route_text: null, frequency_text: null, duration_text: null, instructions: b.instructions || null }; e.prescriptions.push(p); touch(e, "Ordonnance créée"); return send(200, { id: p.id }); }
  const rx = (id) => { for (const e of encounters) for (const p of e.prescriptions) if (p.id === Number(id)) return p; return null; };
  if ((g = m(/^doctor\/me\/prescriptions\/(\d+)\/sign$/, "POST"))) { const p = rx(g[1]); p.status = "SIGNED"; p.signed_at = iso(Date.now()); return send(200, { status: "SIGNED" }); }
  if ((g = m(/^doctor\/me\/prescriptions\/(\d+)\/release$/, "POST"))) { const p = rx(g[1]); p.released_at = iso(Date.now()); return send(200, { released: true }); }
  if ((g = m(/^doctor\/me\/prescriptions\/(\d+)$/, "DELETE"))) { const p = rx(g[1]); if (p) p.status = "VOID"; res.writeHead(204); return res.end(); }
  if (m(/^doctor\/me\/appointments$/)) return send(200, appointments);
  if ((g = m(/^doctor\/me\/appointments\/(\d+)$/, "PATCH"))) { const a = appointments.find(x => x.id === Number(g[1])); const map = { CONFIRM: "CONFIRMED", DECLINE: "DECLINED", COMPLETE: "COMPLETED" }; if (a && map[b.action]) { a.status = map[b.action]; a.updated_at = iso(Date.now()); } return send(200, { id: a?.id, status: a?.status }); }
  if (m(/^doctor\/me\/availability\/day$/)) {
    const date = url.searchParams.get("date"); const list = slots.filter(s => { const d = new Date(s.starts_at_utc); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === date; });
    return send(200, { date, slots: list.map(s => ({ id: s.id, starts_at_utc: s.starts_at_utc, ends_at_utc: s.ends_at_utc, state: s.state, booked_status: s.booked && ["REQUESTED", "CONFIRMED"].includes(s.booked.status) ? s.booked.status : null, booked_patient: s.booked && ["REQUESTED", "CONFIRMED"].includes(s.booked.status) ? s.booked.patient_name : null })) });
  }
  if ((g = m(/^doctor\/me\/slots\/(\d+)\/state$/, "PATCH"))) { const s = slots.find(x => x.id === Number(g[1])); if (s) s.state = b.state; return send(200, { id: s?.id, state: s?.state }); }
  if (m(/^doctor\/me\/patients$/)) { const q = (url.searchParams.get("q") ?? "").toLowerCase(); return send(200, patients.filter(p => !q || p.display_name.toLowerCase().includes(q)).map(({ email, ...p }) => (void email, p))); }
  if ((g = m(/^doctor\/me\/patients\/(\d+)$/))) {
    const p = patients.find(x => x.id === Number(g[1])); if (!p) return send(404, { error: "Not found" });
    const encs = encounters.filter(e => e.patient_id === p.id);
    return send(200, { ...p, emergency_contact_name: p.id === 2 ? "Leïla Haddad" : null, emergency_contact_phone: p.id === 2 ? "+33 6 98 76 54 32" : null, context: encs[0]?.patientContext ?? [], encounters: encs.map(e => ({ id: e.id, visit_type: e.visit_type, status: e.status, chief_complaint: e.chief_complaint, occurred_at: e.occurred_at })) });
  }
  if (/\.pdf$/.test(path)) return pdf();

  // patient
  if (m(/^patient\/me\/appointments$/)) return send(200, appointments.filter(a => a.patient_id === uid));
  if (m(/^patient\/me\/appointments$/, "POST")) {
    const i = slots.findIndex(s => s.id === b.slotId); if (i < 0 || slots[i].booked && ["REQUESTED", "CONFIRMED"].includes(slots[i].booked.status)) return send(409, { error: "Ce créneau vient d’être pris." });
    book(i, uid, "REQUESTED", b.reason); return send(200, { id: appointments.at(-1).id });
  }
  if ((g = m(/^patient\/me\/appointments\/(\d+)$/, "PATCH"))) { const a = appointments.find(x => x.id === Number(g[1]) && x.patient_id === uid); const map = { CANCEL: "CANCELED", ACCEPT_PROPOSAL: "CONFIRMED", REJECT_PROPOSAL: "DECLINED" }; if (a && map[b.action]) a.status = map[b.action]; return send(200, { id: a?.id, status: a?.status }); }
  if (m(/^patient\/me\/care-team$/)) return send(200, [{ id: 1, display_name: "Dr Sarah Benali", specialty: "Pneumologie", location_label: "Paris 11e" }]);
  if (m(/^patient\/me\/timeline$/)) return send(200, [
    { kind: "CONVERSATION", ref: 801, encounter_id: 102, label: "Question sur mon inhalateur", detail: "Dr Sarah Benali a répondu", at: iso(now - 28 * H) },
    { kind: "PRESCRIPTION", ref: 501, encounter_id: 102, label: "Salbutamol 100 µg", detail: "Ordonnance signée", at: iso(now - 4 * H) },
    { kind: "APPOINTMENT", ref: 1, encounter_id: null, label: "Contrôle de l’asthme", detail: "Rendez-vous confirmé", at: iso(now - 2 * D) },
    { kind: "VISIT_SUMMARY", ref: 701, encounter_id: 105, label: "Bilan respiratoire annuel", detail: "Compte rendu partagé", at: iso(now - 39 * D) }]);
  if (m(/^patient\/me\/records$/)) {
    const mineEnc = encounters.filter(e => e.patient_id === uid);
    return send(200, {
      summaries: mineEnc.filter(e => e.release).map(e => ({ release_id: e.release.id, encounter_id: e.id, summary_text: e.release.summary_text, findings_text: e.release.findings_text, next_steps_text: e.release.next_steps_text, warning_signs_text: e.release.warning_signs_text, released_at: e.release.released_at, visit_at: e.occurred_at, visit_type: e.visit_type, follow_up_at: null, clinician: "Dr Sarah Benali" })),
      diagnoses: mineEnc.flatMap(e => e.diagnoses.filter(d => d.released_at).map(d => ({ description: d.description, code_system: d.code_system, code: d.code, encounter_id: e.id, released_at: d.released_at, created_at: d.created_at }))),
      prescriptions: mineEnc.flatMap(e => e.prescriptions.filter(p => p.status === "SIGNED" && p.released_at).map(p => ({ id: p.id, encounter_id: e.id, item_name: p.item_name, dose_text: p.dose_text, route_text: p.route_text, frequency_text: p.frequency_text, duration_text: p.duration_text, instructions: p.instructions, signed_at: p.signed_at }))),
    });
  }
  if (m(/^patient\/me\/refills$/)) return send(200, refills.filter(r => r.patient_id === uid));
  if (m(/^patient\/me\/refills$/, "POST")) { const r = { id: nextId(), medication_name: b.medicationName, note: b.note ?? null, status: "REQUESTED", decision_note: null, decided_at: null, created_at: iso(Date.now()), doctor_name: "Dr Sarah Benali", patient_name: me.display_name, patient_id: uid }; refills.push(r); return send(200, { id: r.id }); }
  if (m(/^doctors\/me\/directory$/)) {
    const open = slots.filter(s => s.state === "OPEN" && !s.booked && new Date(s.starts_at_utc).getTime() > Date.now());
    return send(200, [{ id: 1, name: "Dr Sarah Benali", specialty: "Pneumologie", public_bio: users[1].public_bio, languages: users[1].languages, location_label: "Paris 11e", clinic_name: users[1].clinic_name, city: "Paris", latitude: null, longitude: null, accepting_requests: true, rating_average: 4.8, rating_total: 126, next_available: open[0]?.starts_at_utc ?? null, open_week: open.length }]);
  }
  if ((g = m(/^doctors\/(\d+)\/details$/))) {
    const open = slots.filter(s => s.state === "OPEN" && !s.booked && new Date(s.starts_at_utc).getTime() > Date.now());
    return send(200, { id: 1, name: "Dr Sarah Benali", specialty: "Pneumologie", public_bio: users[1].public_bio, languages: users[1].languages, location_label: "Paris 11e", clinic_name: users[1].clinic_name, city: "Paris", accepting_requests: true, rating_average: 4.8, rating_total: 126,
      reviews: [{ stars: 5, author_label: "Patient vérifié", comment: "Très à l’écoute, explications claires.", created_at: iso(now - 20 * D) }, { stars: 4, author_label: "Patient vérifié", comment: "Ponctuelle et rassurante.", created_at: iso(now - 60 * D) }],
      slots: open.map(s => ({ id: s.id, starts_at_utc: s.starts_at_utc, ends_at_utc: s.ends_at_utc })) });
  }
  return send(404, { error: `Not available in the mobile mock: ${req.method} ${path}` });
});

server.listen(PORT, "0.0.0.0", () => console.log(`AERIS mobile mock API on http://127.0.0.1:${PORT}/api/v1 (dev only)`));
