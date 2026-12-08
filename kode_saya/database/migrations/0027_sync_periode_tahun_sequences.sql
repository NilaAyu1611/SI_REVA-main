SELECT setval(
    pg_get_serial_sequence('sireva.periode', 'id'),
    COALESCE((SELECT MAX(id) FROM sireva.periode), 0) + 1,
    false
);
--> statement-breakpoint
SELECT setval(
    pg_get_serial_sequence('sireva.tahun', 'id'),
    COALESCE((SELECT MAX(id) FROM sireva.tahun), 0) + 1,
    false
);