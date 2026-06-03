-- Sample data (users seeded via database/seed.js — Admin only)
-- Default admin: admin@fems.com / Password123!

INSERT INTO fire_extinguishers (serial_number, location, type, size, installation_date, expiry_date, created_by) VALUES
('FE-2024-001', 'Building A - Floor 1 - Lobby', 'Water', '5 lbs', '2024-01-15', '2026-01-15', 'a0000000-0000-4000-8000-000000000001'),
('FE-2024-002', 'Building A - Floor 2 - Corridor', 'CO2', '9 lbs', '2024-02-20', '2026-02-20', 'a0000000-0000-4000-8000-000000000001'),
('FE-2024-003', 'Building B - Kitchen', 'Foam', '12 lbs', '2023-06-10', '2025-06-10', 'a0000000-0000-4000-8000-000000000001'),
('FE-2024-004', 'Building B - Server Room', 'CO2', '5 lbs', '2024-03-01', '2026-03-01', 'a0000000-0000-4000-8000-000000000001'),
('FE-2023-015', 'Warehouse - Section C', 'Dry Chemical', '2.5 lbs', '2022-11-05', '2024-11-05', 'a0000000-0000-4000-8000-000000000001');

INSERT INTO notifications (user_id, message, status, type) VALUES
('a0000000-0000-4000-8000-000000000001', 'Welcome to Fire Extinguisher Management System', 'unread', 'info');
