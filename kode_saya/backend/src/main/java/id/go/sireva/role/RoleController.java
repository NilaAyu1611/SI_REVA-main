package id.go.sireva.role;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/roles")
public class RoleController {
    private final JdbcTemplate jdbcTemplate;

    public RoleController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Map<String, Object>> findAll() {
        return jdbcTemplate.queryForList("""
                SELECT DISTINCT ON (canonical.kode)
                    canonical.id,
                    canonical.nama_role AS "namaRole",
                    canonical.kode,
                    canonical.deskripsi
                FROM (
                    SELECT
                        r.id,
                        r.nama_role,
                        r.deskripsi,
                        COALESCE(
                            r.kode,
                            CASE r.id
                                WHEN 1 THEN 'super_admin'
                                WHEN 2 THEN 'pimpinan'
                                WHEN 3 THEN 'unit_kerja'
                                WHEN 4 THEN 'user_admin'
                                WHEN 5 THEN 'verifikator'
                                ELSE NULL
                            END
                        ) AS kode
                    FROM sireva.roles r
                ) canonical
                WHERE canonical.kode IN (
                    'super_admin', 'pimpinan', 'unit_kerja', 'user_admin', 'verifikator'
                )
                ORDER BY canonical.kode, canonical.id
                """);
    }
}
