package id.go.sireva.notification;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class NotificationRepository {

    private static final RowMapper<NotificationRecord> ROW_MAPPER = (rs, rowNum) -> new NotificationRecord(
            rs.getLong("id"),
            rs.getLong("user_id"),
            rs.getString("kind"),
            rs.getString("title"),
            rs.getString("body"),
            rs.getString("link_path"),
            optionalInstant(rs.getTimestamp("read_at")),
            rs.getTimestamp("created_at").toInstant());

    private final JdbcTemplate jdbcTemplate;

    public NotificationRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private static Instant optionalInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }

    public List<NotificationRecord> listForUser(long userId, int limit) {
        int cap = Math.min(Math.max(limit, 1), 100);
        return jdbcTemplate.query(
                """
                        SELECT id, user_id, kind, title, body, link_path, read_at, created_at
                        FROM sireva.notifications
                        WHERE user_id = ?
                        ORDER BY created_at DESC
                        LIMIT ?
                        """,
                ROW_MAPPER,
                userId,
                cap);
    }

    public long countUnread(long userId) {
        Long n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*) FROM sireva.notifications
                        WHERE user_id = ? AND read_at IS NULL
                        """,
                Long.class,
                userId);
        return n == null ? 0L : n;
    }

    public long insert(long userId, String kind, String title, String body, String linkPath) {
        return jdbcTemplate.queryForObject(
                """
                        INSERT INTO sireva.notifications (user_id, kind, title, body, link_path)
                        VALUES (?, ?, ?, ?, ?)
                        RETURNING id
                        """,
                Long.class,
                userId,
                kind == null || kind.isBlank() ? "info" : kind,
                title,
                body == null ? "" : body,
                linkPath);
    }

    public boolean markRead(long notificationId, long userId) {
        return jdbcTemplate.update(
                """
                        UPDATE sireva.notifications
                        SET read_at = NOW()
                        WHERE id = ? AND user_id = ? AND read_at IS NULL
                        """,
                notificationId,
                userId) > 0;
    }

    public int markAllRead(long userId) {
        return jdbcTemplate.update(
                """
                        UPDATE sireva.notifications
                        SET read_at = NOW()
                        WHERE user_id = ? AND read_at IS NULL
                        """,
                userId);
    }

    public Optional<NotificationRecord> findById(long id, long userId) {
        var rows = jdbcTemplate.query(
                """
                        SELECT id, user_id, kind, title, body, link_path, read_at, created_at
                        FROM sireva.notifications
                        WHERE id = ? AND user_id = ?
                        """,
                ROW_MAPPER,
                id,
                userId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public List<Long> userIdsForUnit(long unitKerjaId) {
        return jdbcTemplate.queryForList(
                """
                        SELECT DISTINCT u.id
                        FROM sireva.users u
                        INNER JOIN sireva.user_roles ur ON ur.user_id = u.id
                        INNER JOIN sireva.roles r ON r.id = ur.role_id
                        WHERE ur.unit_kerja_id = ?
                          AND LOWER(r.kode) = 'unit_kerja'
                          AND COALESCE(u.is_active, TRUE) = TRUE
                        """,
                Long.class,
                unitKerjaId);
    }

    public Long findUnitKerjaIdByNama(String unitNama) {
        if (unitNama == null || unitNama.isBlank()) {
            return null;
        }
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT id FROM sireva.unit_kerja
                        WHERE LOWER(TRIM(nama)) = LOWER(TRIM(?))
                        LIMIT 1
                        """,
                unitNama.trim());
        if (rows.isEmpty()) {
            return null;
        }
        Object id = rows.get(0).get("id");
        return id instanceof Number number ? number.longValue() : null;
    }

    public List<Long> userIdsForRoleKode(String roleKode) {
        return jdbcTemplate.queryForList(
                """
                        SELECT DISTINCT u.id
                        FROM sireva.users u
                        LEFT JOIN sireva.user_roles ur ON ur.user_id = u.id
                        LEFT JOIN sireva.roles r_role ON r_role.id = ur.role_id
                        LEFT JOIN sireva.roles r_primary ON r_primary.id = u.role_id
                        WHERE COALESCE(u.is_active, TRUE) = TRUE
                          AND (
                            LOWER(COALESCE(r_role.kode, '')) = LOWER(?)
                            OR LOWER(COALESCE(r_primary.kode, '')) = LOWER(?)
                            OR LOWER(
                              CASE u.role_id
                                WHEN 1 THEN 'super_admin'
                                WHEN 2 THEN 'pimpinan'
                                WHEN 3 THEN 'unit_kerja'
                                WHEN 4 THEN 'user_admin'
                                WHEN 5 THEN 'verifikator'
                                ELSE ''
                              END
                            ) = LOWER(?)
                          )
                        """,
                Long.class,
                roleKode,
                roleKode,
                roleKode);
    }

    public record KelompokLeaderUser(long userId, String roleKode, long assignedUnitKerjaId) {
    }

    public List<KelompokLeaderUser> listKelompokLeaderUsers() {
        return jdbcTemplate.query(
                """
                        SELECT DISTINCT u.id AS user_id, LOWER(r.kode) AS role_kode, ur.unit_kerja_id
                        FROM sireva.users u
                        INNER JOIN sireva.user_roles ur ON ur.user_id = u.id
                        INNER JOIN sireva.roles r ON r.id = ur.role_id
                        WHERE LOWER(r.kode) IN ('pimpinan', 'user_admin')
                          AND ur.unit_kerja_id IS NOT NULL
                          AND COALESCE(u.is_active, TRUE) = TRUE
                        """,
                (rs, rowNum) -> new KelompokLeaderUser(
                        rs.getLong("user_id"),
                        rs.getString("role_kode"),
                        rs.getLong("unit_kerja_id")));
    }
}