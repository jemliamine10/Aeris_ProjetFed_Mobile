"""Screenshots of the app inside the phone frame (web preview), for review. Dev only."""
import sys
from playwright.sync_api import sync_playwright
B = "http://localhost:8081"
OUT = "dev/shots"
def shot(pg, name, wait=1500):
    pg.wait_for_timeout(wait); pg.screenshot(path=f"{OUT}/{name}.png")
def scroll(pg, dy):
    pg.mouse.move(720, 500)
    for _ in range(8): pg.mouse.wheel(0, dy / 8); pg.wait_for_timeout(60)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 960}, device_scale_factor=1)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.goto(B + "/"); pg.wait_for_timeout(5000); shot(pg, "01_welcome", 2500)
    scroll(pg, 800); shot(pg, "02_welcome_platform", 1800)
    scroll(pg, 900); shot(pg, "03_welcome_personas", 1800)
    scroll(pg, 1300); shot(pg, "04_welcome_trust", 1800)
    scroll(pg, 2000); shot(pg, "05_welcome_cta", 1800)
    pg.goto(B + "/login"); pg.wait_for_timeout(2500); shot(pg, "06_login")
    def login(email):
        pg.get_by_placeholder("vous@exemple.com").fill(email)
        pg.get_by_placeholder("Votre mot de passe").fill("AerisMobile2026!")
        pg.get_by_text("Se connecter", exact=True).click(); pg.wait_for_timeout(3500)
    login("docteur@aeris.local"); shot(pg, "10_doctor_triage", 2000)
    scroll(pg, 900); shot(pg, "11_doctor_triage_list", 1500)
    pg.goto(B + "/doctor/encounter/101"); shot(pg, "12_doctor_encounter", 3000)
    scroll(pg, 900); shot(pg, "13_doctor_encounter_2", 1500)
    pg.goto(B + "/doctor/agenda"); shot(pg, "14_doctor_agenda", 3000)
    pg.get_by_text("Créneaux", exact=True).click(); shot(pg, "15_doctor_slots", 2500)
    pg.goto(B + "/doctor/messages"); shot(pg, "16_doctor_messages", 3000)
    pg.goto(B + "/doctor/thread/801"); shot(pg, "17_doctor_thread", 3000)
    pg.goto(B + "/doctor/patients"); shot(pg, "18_doctor_patients", 3000)
    pg.goto(B + "/doctor/profile"); shot(pg, "19_doctor_profile", 3000)
    pg.goto(B + "/doctor/encounter/102"); pg.wait_for_timeout(2500)
    pg.get_by_text("Nouvelle note", exact=True).click(); shot(pg, "20_doctor_sheet", 1500)
    # patient
    ctx = b.new_context(viewport={"width": 1440, "height": 960}); pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(B + "/login"); pg.wait_for_timeout(3000); login("patient@aeris.local"); shot(pg, "30_patient_home", 2000)
    scroll(pg, 800); shot(pg, "31_patient_home_2", 1500)
    pg.goto(B + "/patient/appointments"); shot(pg, "32_patient_appointments", 3000)
    pg.goto(B + "/patient/book/1"); shot(pg, "33_patient_book", 3000)
    pg.goto(B + "/patient/records"); shot(pg, "34_patient_records", 3000)
    pg.goto(B + "/patient/messages"); shot(pg, "35_patient_messages", 3000)
    b.close()
print("errors:", errors[:12])
