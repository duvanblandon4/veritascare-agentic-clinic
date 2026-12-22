// Registers VeritasCare Community Clinic's page operations with the Open Agentic Web runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getClinicStateAction());
    actions.register(SiteActions.filterAppointmentsAction());
    actions.register(SiteActions.selectSlotAction());
    actions.register(SiteActions.bookAppointmentAction());
    actions.register(SiteActions.cancelAppointmentAction());
  }

  static getClinicStateAction() {
    return {
      name: "get_clinic_state",
      description: "Read the clinic address, hours, accepted insurances, copays, specialties, self-pay fees, visit preparation instructions, open appointment slots, active filters, booked session appointments, and current stateVersion. Call this before answering facts or booking.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static filterAppointmentsAction() {
    return {
      name: "filter_appointments",
      description: "Filter the visible open appointment slots on the page by specialtyId and/or visit mode (In-Person or Telehealth). Returns the matching open slots and current stateVersion.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          specialtyId: {
            type: "string",
            enum: ["all", ...App.page.specialtyIds()],
            description: "Specialty filter id, or 'all'.",
          },
          mode: {
            type: "string",
            enum: ["all", "In-Person", "Telehealth"],
            description: "Visit mode filter, or 'all'.",
          },
        },
      },
      execute: (args) => App.page.filterAppointments(args),
    };
  }

  static selectSlotAction() {
    return {
      name: "select_slot",
      description: "Select a specific open appointment slotId on the page to highlight it in the schedule and pre-fill the booking form.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["slotId"],
        properties: {
          slotId: {
            type: "string",
            enum: App.page.slotIds(),
            description: "Open slotId from website_get_clinic_state.",
          },
        },
      },
      execute: (args) => App.page.selectSlot(args),
    };
  }

  static bookAppointmentAction() {
    return {
      name: "book_appointment",
      description: "Book a demo clinic appointment for a specific open slotId. Requires patientName, accepted insurance (or Self-Pay (No Insurance)), and the latest stateVersion from website_get_clinic_state in this turn. The browser asks the visitor to confirm before booking.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["slotId", "patientName", "insurance", "expectedVersion"],
        properties: {
          slotId: {
            type: "string",
            enum: App.page.slotIds(),
            description: "Open slotId from website_get_clinic_state.",
          },
          patientName: {
            type: "string",
            maxLength: 80,
            description: "Patient's full name.",
          },
          insurance: {
            type: "string",
            enum: App.page.insurances(),
            description: "Accepted insurance name or 'Self-Pay (No Insurance)'.",
          },
          reasonForVisit: {
            type: "string",
            maxLength: 160,
            description: "Short non-emergency reason for the visit.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest stateVersion from website_get_clinic_state in this turn.",
          },
        },
      },
      execute: (args) => App.page.bookAppointment(args),
    };
  }

  static cancelAppointmentAction() {
    return {
      name: "cancel_appointment",
      description: "Cancel a previously booked demo appointment by its confirmationCode (e.g. VC-1001) and latest stateVersion. The browser asks the visitor to confirm before cancelling.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["confirmationCode", "expectedVersion"],
        properties: {
          confirmationCode: {
            type: "string",
            maxLength: 24,
            description: "Confirmation code returned when the visit was booked.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest stateVersion from website_get_clinic_state in this turn.",
          },
        },
      },
      execute: (args) => App.page.cancelAppointment(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
