import test from "node:test";
import assert from "node:assert/strict";
import { App } from "../script.js";
import { registerActions } from "../site-actions.js";
import { AssistantMount } from "../site.js";

test("registers all 5 grounded site actions with expected effects", () => {
  const registered = new Map();
  registerActions({ register: (def) => registered.set(def.name, def) });

  assert.equal(registered.get("get_clinic_state")?.effect, "read");
  assert.equal(registered.get("filter_appointments")?.effect, "write");
  assert.equal(registered.get("select_slot")?.effect, "write");
  assert.equal(registered.get("book_appointment")?.effect, "irreversible");
  assert.equal(registered.get("cancel_appointment")?.effect, "irreversible");
});

test("booking and cancelling enforce stateVersion and reopen slots", () => {
  const state0 = App.page.getState();
  const slot = state0.availableSlots[0];

  const badVersion = App.page.bookAppointment({
    slotId: slot.id,
    patientName: "Jordan Rivera",
    insurance: "Aetna",
    expectedVersion: state0.stateVersion + 99,
  });
  assert.equal(badVersion.ok, false);

  const booked = App.page.bookAppointment({
    slotId: slot.id,
    patientName: "Jordan Rivera",
    insurance: "Aetna",
    reasonForVisit: "Annual checkup",
    expectedVersion: state0.stateVersion,
  });
  assert.equal(booked.ok, true);
  assert.match(booked.appointment.confirmationCode, /^VC-\d+$/);

  const state1 = App.page.getState();
  assert.equal(state1.stateVersion, state0.stateVersion + 1);
  assert.equal(state1.availableSlots.some((s) => s.id === slot.id), false);

  const reviewCancel = AssistantMount.reviewDetails("cancel_appointment", {
    confirmationCode: booked.appointment.confirmationCode,
    expectedVersion: state1.stateVersion,
  });
  assert.equal(reviewCancel["Confirmation Code"], booked.appointment.confirmationCode);

  const cancelled = App.page.cancelAppointment({
    confirmationCode: booked.appointment.confirmationCode,
    expectedVersion: state1.stateVersion,
  });
  assert.equal(cancelled.ok, true);
  assert.equal(App.page.getState().availableSlots.some((s) => s.id === slot.id), true);
});
