package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PlanningBaselineLogRepository {
    private final JdbcTemplate jdbcTemplate;

    public PlanningBaselineLogRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void insert(
            String level,
            long pkUsulanId,
            BigDecimal nilaiLama,
            BigDecimal nilaiBaru,
            String urlLama,
            String urlBaru,
            String alasan,
            Long diubahOleh) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.planning_baseline_logs
                            (level, pk_usulan_id, nilai_lama, nilai_baru, url_lama, url_baru, alasan, diubah_oleh)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                level,
                pkUsulanId,
                nilaiLama,
                nilaiBaru,
                urlLama,
                urlBaru,
                alasan,
                diubahOleh);
    }

    public List<Map<String, Object>> listForUsulan(String level, long pkUsulanId) {
        return jdbcTemplate.query(
                """
                        SELECT id,
                               level,
                               pk_usulan_id AS pk_usulan_id,
                               nilai_lama,
                               nilai_baru,
                               url_lama,
                               url_baru,
                               alasan,
                               diubah_oleh,
                               created_at::text AS created_at
                        FROM sireva.planning_baseline_logs
                        WHERE level = ? AND pk_usulan_id = ?
                        ORDER BY created_at ASC, id ASC
                        """,
                id.go.sireva.common.JdbcRows.CAMEL_MAP,
                level,
                pkUsulanId);
    }

    public Long latestEditorUserId(String level, long pkUsulanId) {
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT diubah_oleh
                        FROM sireva.planning_baseline_logs
                        WHERE level = ? AND pk_usulan_id = ?
                        ORDER BY created_at DESC, id DESC
                        LIMIT 1
                        """,
                level,
                pkUsulanId);
        if (rows.isEmpty() || rows.get(0).get("diubah_oleh") == null) {
            return null;
        }
        return ((Number) rows.get(0).get("diubah_oleh")).longValue();
    }
}