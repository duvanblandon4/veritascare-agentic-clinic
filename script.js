// VeritasCare Community Clinic — interactive page state and operations.
// Both the visible UI controls and the Open Agentic Web assistant call App.page methods
// so business rules, validation, and state stay in one source of truth.

const CLINIC_INFO = {
  name: "VeritasCare Community Clinic",
  address: "420 Cedar Grove Ave, Suite 210, Austin, TX 78702",
  phone: "(512) 555-0194",
  hours: {
    mondayToFriday: "08:00 – 19:00",
    saturday: "09:00 – 15:00",
    sunday: "Closed",
  },
  insurancesAccepted: [
    "BlueCross BlueShield",
    "Aetna",
    "UnitedHealthcare",
    "Cigna",
    "Self-Pay (No Insurance)",
  ],
  copayByInsurance: {
    "BlueCross BlueShield": 25,
    "Aetna": 30,
    "UnitedHealthcare": 30,
    "Cigna": 25,
    "Self-Pay (No Insurance)": null,
  },
  emergencyNotice: "For chest pain, severe bleeding, difficulty breathing, or any life-threatening emergency, call 911 or go to the nearest emergency room immediately.",
};

const SPECIALTIES = [
  {
    id: "primary-care",
    name: "Primary Care",
    selfPayFee: 95,
    durationMinutes: 30,
    prep: "Bring a photo ID, your insurance card (if applicable), and a list of current medications.",
  },
  {
    id: "dermatology",
    name: "Dermatology",
    selfPayFee: 135,
    durationMinutes: 30,
    prep: "Arrive with clean skin without heavy makeup or lotions on areas you want examined.",
  },
  {
    id: "pediatrics",
    name: "Pediatrics",
    selfPayFee: 105,
    durationMinutes: 30,
    prep: "Bring your child's immunization record and any school or sports physical forms.",
  },
  {
    id: "lab-diagnostics",
    name: "Lab & Diagnostics",
    selfPayFee: 65,
    durationMinutes: 20,
    prep: "Fast for 8–12 hours before lipid or glucose blood panels (plain water is encouraged).",
  },
];

const INITIAL_SLOTS = [
  { id: "slot-pc-0900", doctor: "Dr. Elena Morales, MD", specialtyId: "primary-care", specialty: "Primary Care", day: "Tomorrow", time: "09:00", mode: "In-Person", available: true },
  { id: "slot-pc-1130", doctor: "Dr. Elena Morales, MD", specialtyId: "primary-care", specialty: "Primary Care", day: "Tomorrow", time: "11:30", mode: "Telehealth", available: true },
  { id: "slot-pc-1500", doctor: "Dr. Marcus Chen, DO", specialtyId: "primary-care", specialty: "Primary Care", day: "Tomorrow", time: "15:00", mode: "In-Person", available: true },
  { id: "slot-derm-1000", doctor: "Dr. Priya Nair, MD", specialtyId: "dermatology", specialty: "Dermatology", day: "Tomorrow", time: "10:00", mode: "In-Person", available: true },
  { id: "slot-derm-1400", doctor: "Dr. Priya Nair, MD", specialtyId: "dermatology", specialty: "Dermatology", day: "Thursday", time: "14:00", mode: "In-Person", available: true },
  { id: "slot-ped-0930", doctor: "Dr. Hannah Brooks, MD", specialtyId: "pediatrics", specialty: "Pediatrics", day: "Tomorrow", time: "09:30", mode: "In-Person", available: true },
  { id: "slot-ped-1600", doctor: "Dr. Hannah Brooks, MD", specialtyId: "pediatrics", specialty: "Pediatrics", day: "Thursday", time: "16:00", mode: "Telehealth", available: true },
  { id: "slot-lab-0815", doctor: "Lab Team (Phlebotomy)", specialtyId: "lab-diagnostics", specialty: "Lab & Diagnostics", day: "Tomorrow", time: "08:15", mode: "In-Person", available: true },
  { id: "slot-lab-1045", doctor: "Lab Team (Phlebotomy)", specialtyId: "lab-diagnostics", specialty: "Lab & Diagnostics", day: "Tomorrow", time: "10:45", mode: "In-Person", available: true },
];

class ClinicPage {
  constructor() {
    this.slots = INITIAL_SLOTS.map((s) => ({ ...s }));
    this.appointments = [];
    this.activeFilter = { specialtyId: "all", mode: "all" };
    this.selectedSlotId = null;
    this.stateVersion = 1;
    this.nextBookingNumber = 1001;
  }

  specialtyIds() {
    return SPECIALTIES.map((s) => s.id);
  }

  slotIds() {
    return this.slots.map((s) => s.id);
  }

  insurances() {
    return [...CLINIC_INFO.insurancesAccepted];
  }

  estimateCost(specialtyId, insurance) {
    const spec = SPECIALTIES.find((s) => s.id === specialtyId);
    if (!spec) return null;
    const copay = CLINIC_INFO.copayByInsurance[insurance];
    if (typeof copay === "number") {
      return { amount: copay, label: `$${copay} estimated copay (${insurance})` };
    }
    return { amount: spec.selfPayFee, label: `$${spec.selfPayFee} transparent self-pay` };
  }

  getState() {
    const filtered = this.getFilteredSlots();
    return {
      clinic: CLINIC_INFO,
      specialties: SPECIALTIES.map((s) => ({ ...s })),
      activeFilter: { ...this.activeFilter },
      selectedSlotId: this.selectedSlotId,
      stateVersion: this.stateVersion,
      availableSlots: this.slots.filter((s) => s.available).map((s) => ({ ...s })),
      visibleSlots: filtered.map((s) => ({ ...s })),
      appointments: this.appointments.map((a) => ({ ...a })),
      limitations: [
        "Cannot provide medical diagnoses, prescribe controlled substances, or handle emergencies (call 911).",
        "Cannot process online card payments or verify live insurance deductibles.",
        "Demo appointments live in browser memory for this session and do not send SMS or email reminders.",
      ],
    };
  }

  getFilteredSlots() {
    return this.slots.filter((s) => {
      if (!s.available) return false;
      if (this.activeFilter.specialtyId !== "all" && s.specialtyId !== this.activeFilter.specialtyId) return false;
      if (this.activeFilter.mode !== "all" && s.mode !== this.activeFilter.mode) return false;
      return true;
    });
  }

  filterAppointments({ specialtyId = "all", mode = "all" } = {}) {
    const validSpecs = ["all", ...this.specialtyIds()];
    const validModes = ["all", "In-Person", "Telehealth"];
    if (!validSpecs.includes(specialtyId)) {
      return { ok: false, reason: `Unknown specialtyId "${specialtyId}". Choose one of: ${validSpecs.join(", ")}.`, field: "specialtyId" };
    }
    if (!validModes.includes(mode)) {
      return { ok: false, reason: `Unknown mode "${mode}". Choose one of: ${validModes.join(", ")}.`, field: "mode" };
    }
    this.activeFilter = { specialtyId, mode };
    this.render();
    return {
      ok: true,
      activeFilter: { ...this.activeFilter },
      matchingSlots: this.getFilteredSlots().map((s) => ({ ...s })),
      stateVersion: this.stateVersion,
    };
  }

  selectSlot({ slotId } = {}) {
    const slot = this.slots.find((s) => s.id === slotId);
    if (!slot) {
      return { ok: false, reason: `Slot "${slotId}" does not exist.`, field: "slotId" };
    }
    if (!slot.available) {
      return { ok: false, reason: `Slot "${slotId}" is already booked.`, field: "slotId" };
    }
    this.selectedSlotId = slot.id;
    this.render();
    return { ok: true, selectedSlot: { ...slot }, stateVersion: this.stateVersion };
  }

  checkBooking(args = {}) {
    const { slotId, patientName, insurance, reasonForVisit = "", expectedVersion } = args;
    if (typeof expectedVersion === "number" && expectedVersion !== this.stateVersion) {
      return {
        ok: false,
        reason: `Schedule state changed (expected version ${expectedVersion}, current is ${this.stateVersion}). Read clinic state again before booking.`,
        field: "expectedVersion",
      };
    }
    const slot = this.slots.find((s) => s.id === slotId);
    if (!slot) {
      return { ok: false, reason: `Slot "${slotId}" was not found.`, field: "slotId" };
    }
    if (!slot.available) {
      return { ok: false, reason: `That appointment slot (${slot.day} at ${slot.time} with ${slot.doctor}) is no longer available.`, field: "slotId" };
    }
    const cleanName = typeof patientName === "string" ? patientName.trim() : "";
    if (cleanName.length < 2) {
      return { ok: false, reason: "Please provide the patient's full name (at least 2 characters).", field: "patientName" };
    }
    if (!CLINIC_INFO.insurancesAccepted.includes(insurance)) {
      return {
        ok: false,
        reason: `Insurance "${insurance}" is not on our accepted list. Accepted options: ${CLINIC_INFO.insurancesAccepted.join(", ")}.`,
        field: "insurance",
      };
    }
    const cost = this.estimateCost(slot.specialtyId, insurance);
    return {
      ok: true,
      slot: { ...slot },
      patientName: cleanName,
      insurance,
      reasonForVisit: String(reasonForVisit || "General visit").trim().slice(0, 160),
      estimatedFee: cost.label,
      amount: cost.amount,
    };
  }

  bookAppointment(args = {}) {
    const check = this.checkBooking(args);
    if (!check.ok) return check;
    const slot = this.slots.find((s) => s.id === check.slot.id);
    slot.available = false;
    if (this.selectedSlotId === slot.id) {
      this.selectedSlotId = null;
    }
    const code = `VC-${this.nextBookingNumber++}`;
    const appointment = {
      confirmationCode: code,
      slotId: slot.id,
      doctor: slot.doctor,
      specialty: slot.specialty,
      day: slot.day,
      time: slot.time,
      mode: slot.mode,
      patientName: check.patientName,
      insurance: check.insurance,
      reasonForVisit: check.reasonForVisit,
      estimatedFee: check.estimatedFee,
      status: "Confirmed (Session Demo)",
    };
    this.appointments.push(appointment);
    this.stateVersion += 1;
    this.render();
    return { ok: true, appointment, stateVersion: this.stateVersion };
  }

  checkCancel(args = {}) {
    const { confirmationCode, expectedVersion } = args;
    if (typeof expectedVersion === "number" && expectedVersion !== this.stateVersion) {
      return {
        ok: false,
        reason: `Schedule state changed (expected version ${expectedVersion}, current is ${this.stateVersion}). Read clinic state again before cancelling.`,
        field: "expectedVersion",
      };
    }
    const cleanCode = typeof confirmationCode === "string" ? confirmationCode.trim().toUpperCase() : "";
    const appt = this.appointments.find((a) => a.confirmationCode === cleanCode);
    if (!appt) {
      return { ok: false, reason: `No booked appointment found with confirmation code "${cleanCode}".`, field: "confirmationCode" };
    }
    return { ok: true, appointment: { ...appt } };
  }

  cancelAppointment(args = {}) {
    const check = this.checkCancel(args);
    if (!check.ok) return check;
    const idx = this.appointments.findIndex((a) => a.confirmationCode === check.appointment.confirmationCode);
    const [removed] = this.appointments.splice(idx, 1);
    const slot = this.slots.find((s) => s.id === removed.slotId);
    if (slot) slot.available = true;
    this.stateVersion += 1;
    this.render();
    return { ok: true, cancelled: removed, stateVersion: this.stateVersion };
  }

  render() {
    if (typeof document === "undefined") return;
    const specSelect = document.getElementById("filter-specialty");
    const modeSelect = document.getElementById("filter-mode");
    if (specSelect) specSelect.value = this.activeFilter.specialtyId;
    if (modeSelect) modeSelect.value = this.activeFilter.mode;

    const slotsEl = document.getElementById("slots-grid");
    if (slotsEl) {
      const visible = this.getFilteredSlots();
      if (!visible.length) {
        slotsEl.innerHTML = `<p class="empty-state">No open appointments match that filter. Try clearing the specialty or visit mode filter.</p>`;
      } else {
        slotsEl.innerHTML = visible.map((s) => {
          const spec = SPECIALTIES.find((sp) => sp.id === s.specialtyId);
          const isSelected = this.selectedSlotId === s.id;
          return `
            <article class="slot-card ${isSelected ? "selected" : ""}">
              <div class="slot-top">
                <span class="pill">${s.specialty}</span>
                <span class="mode-tag">${s.mode}</span>
              </div>
              <h3>${s.doctor}</h3>
              <p class="slot-time">${s.day} · ${s.time} (${spec.durationMinutes} min)</p>
              <p class="slot-fee">Self-pay $${spec.selfPayFee} · Copay from $25</p>
              <button type="button" class="btn ${isSelected ? "btn-primary" : "btn-outline"} slot-pick-btn" data-slot-id="${s.id}">
                ${isSelected ? "Selected ✓" : "Select Time"}
              </button>
            </article>
          `;
        }).join("");
        slotsEl.querySelectorAll(".slot-pick-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.selectSlot({ slotId: btn.dataset.slotId });
            document.getElementById("book-section")?.scrollIntoView({ behavior: "smooth" });
          });
        });
      }
    }

    const slotInput = document.getElementById("book-slot");
    if (slotInput) {
      const openSlots = this.slots.filter((s) => s.available);
      slotInput.innerHTML = openSlots.map((s) =>
        `<option value="${s.id}" ${s.id === this.selectedSlotId ? "selected" : ""}>${s.day} ${s.time} — ${s.doctor} (${s.specialty}, ${s.mode})</option>`
      ).join("");
    }

    const apptsEl = document.getElementById("appointments-list");
    if (apptsEl) {
      if (!this.appointments.length) {
        apptsEl.innerHTML = `<p class="empty-state">No appointments booked yet in this session.</p>`;
      } else {
        apptsEl.innerHTML = this.appointments.map((a) => `
          <article class="appt-card">
            <div>
              <span class="code-badge">${a.confirmationCode}</span>
              <h3>${a.specialty} — ${a.doctor}</h3>
              <p>${a.day} at ${a.time} (${a.mode}) · Patient: <strong>${a.patientName}</strong></p>
              <p class="muted-line">${a.estimatedFee} · Reason: ${a.reasonForVisit}</p>
            </div>
            <button type="button" class="btn btn-danger-outline cancel-appt-btn" data-code="${a.confirmationCode}">
              Cancel Visit
            </button>
          </article>
        `).join("");
        apptsEl.querySelectorAll(".cancel-appt-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const res = this.cancelAppointment({
              confirmationCode: btn.dataset.code,
              expectedVersion: this.stateVersion,
            });
            const msgEl = document.getElementById("booking-feedback");
            if (msgEl && res.ok) {
              msgEl.textContent = `Appointment ${res.cancelled.confirmationCode} cancelled and slot reopened.`;
            }
          });
        });
      }
    }
  }

  bindDom() {
    if (typeof document === "undefined") return;
    const specSelect = document.getElementById("filter-specialty");
    const modeSelect = document.getElementById("filter-mode");
    specSelect?.addEventListener("change", () => {
      this.filterAppointments({ specialtyId: specSelect.value, mode: modeSelect.value });
    });
    modeSelect?.addEventListener("change", () => {
      this.filterAppointments({ specialtyId: specSelect.value, mode: modeSelect.value });
    });

    const form = document.getElementById("manual-book-form");
    const feedback = document.getElementById("booking-feedback");
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const res = this.bookAppointment({
        slotId: document.getElementById("book-slot").value,
        patientName: document.getElementById("book-name").value,
        insurance: document.getElementById("book-insurance").value,
        reasonForVisit: document.getElementById("book-reason").value,
        expectedVersion: this.stateVersion,
      });
      if (!res.ok) {
        feedback.textContent = res.reason;
        feedback.dataset.state = "error";
      } else {
        feedback.textContent = `Booked! Confirmation ${res.appointment.confirmationCode} for ${res.appointment.day} at ${res.appointment.time}.`;
        feedback.dataset.state = "ok";
        form.reset();
      }
    });

    this.render();
  }
}

export class App {
  static CLINIC_INFO = CLINIC_INFO;
  static SPECIALTIES = SPECIALTIES;
  static page = new ClinicPage();
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.bindDom());
  } else {
    App.page.bindDom();
  }
}
