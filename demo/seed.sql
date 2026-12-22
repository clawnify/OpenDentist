-- Fictional practice records for the disposable template preview.
INSERT INTO operatories (id, name, color, sort_order) VALUES
 (1, 'Room 1', 'sky', 0), (2, 'Room 2', 'emerald', 1);
INSERT INTO practitioners (id, name, role, color, email) VALUES
 (1, 'Dr. Lee', 'dentist', 'teal', 'lee@example.test'),
 (2, 'Sam Taylor', 'hygienist', 'rose', 'sam@example.test');
INSERT INTO treatment_types (id, code, name, duration_minutes, default_fee, color) VALUES
 (1, 'EXAM', 'Exam and cleaning', 30, 120, 'sky'),
 (2, 'CONS', 'Consultation', 20, 80, 'emerald'),
 (3, 'FILL', 'Restoration / Filling', 45, 220, 'amber');
INSERT INTO patients (id, first_name, last_name, email, notes, referral_source) VALUES
 (1, 'Jamie', 'Rivera', 'jamie@example.test', 'Prefers morning appointments. Fictional demo patient.', 'Friend'),
 (2, 'Casey', 'Morgan', 'casey@example.test', 'Fictional demo patient.', 'Website'),
 (3, 'Riley', 'Chen', 'riley@example.test', 'Fictional demo patient.', 'Friend');
INSERT INTO appointments (patient_id, practitioner_id, operatory_id, treatment_type_id, start_time, end_time, status) VALUES
 (1, 1, 1, 1, date('now') || 'T09:00:00', date('now') || 'T09:30:00', 'completed'),
 (2, 2, 2, 1, date('now') || 'T14:00:00', date('now') || 'T14:30:00', 'scheduled'),
 (3, 1, 1, 2, date('now', '+1 day') || 'T10:00:00', date('now', '+1 day') || 'T10:20:00', 'scheduled');
-- Lunch in each room, shown on the agenda beside the appointments.
INSERT INTO appointments (operatory_id, start_time, end_time, kind, title, status) VALUES
 (1, date('now') || 'T12:30:00', date('now') || 'T13:30:00', 'lunch', 'Lunch', 'scheduled'),
 (2, date('now') || 'T12:30:00', date('now') || 'T13:30:00', 'lunch', 'Lunch', 'scheduled');
-- Jamie Rivera's exam this morning: two findings on the chart, a plan with one
-- filling accepted and the other left for later, a dated note and a part-paid
-- invoice. Teeth 36 and 47, so the tooth chart shot can still mark 16 and 26.
INSERT INTO tooth_conditions (patient_id, tooth, surface, condition, recorded_at) VALUES
 (1, '36', NULL, 'caries', date('now') || ' 09:20:00'),
 (1, '47', NULL, 'caries', date('now') || ' 09:22:00');
INSERT INTO treatment_plan_items (patient_id, treatment_type_id, tooth, surface, fee, status, notes, sort_order) VALUES
 (1, 1, NULL, NULL, 120, 'completed', 'This morning''s visit.', 0),
 (1, 3, '36', 'O', 220, 'accepted', 'Booked for next visit.', 1),
 (1, 3, '47', 'O', 220, 'planned', 'Patient will decide after the first filling.', 2);
INSERT INTO clinical_notes (patient_id, practitioner_id, note_date, body) VALUES
 (1, 1, date('now') || ' 09:35:00', 'Exam and cleaning. Occlusal caries on 36 and 47, no pain reported. Patient accepted the filling on 36; 47 to be reviewed at the next visit.');
INSERT INTO invoices (id, patient_id, appointment_id, issued_at, status, total, amount_paid) VALUES
 (1, 1, 1, date('now') || ' 09:40:00', 'open', 120, 50);
INSERT INTO invoice_items (invoice_id, treatment_type_id, description, quantity, unit_price) VALUES
 (1, 1, 'Exam and cleaning', 1, 120);
