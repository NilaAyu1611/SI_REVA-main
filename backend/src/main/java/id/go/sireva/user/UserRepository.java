package id.go.sireva.user;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {
    private static final String USER_COLUMNS =
            "id, username, password, password_plain, alias, unit_kerja, unit_kerja_id, role_id, role, is_active, must_change_password, created_at";
    private static final RowMapper<StoredUser> USER_ROW_MAPPER = (result, rowNumber) -> {
        int roleId = result.getInt("role_id");
        Integer nullableRoleId = result.wasNull() ? null : roleId;
        int unitKerjaId = result.getInt("unit_kerja_id");
        Integer nullableUnitKerjaId = result.wasNull() ? null : unitKerjaId;
        Timestamp createdAt = result.getTimestamp("created_at");
        return new StoredUser(
                result.getLong("id"),
                result.getString("username"),
                result.getString("password"),
                result.getString("password_plain"),
                result.getString("alias"),
                result.getString("unit_kerja"),
                nullableUnitKerjaId,
                nullableRoleId,
                result.getString("role"),
                result.getBoolean("is_active"),
                result.getBoolean("must_change_password"),
                createdAt == null ? null : createdAt.toLocalDateTime());
    };

    private static final String FIND_BY_USERNAME_KEY = """
            SELECT %s
            FROM sireva.users
            WHERE lower(trim(username)) = ?
            ORDER BY id
            """.formatted(USER_COLUMNS);

    /** Skema lama (sebelum migrasi unit_kerja_id / is_active / password_plain). */
    private static final String USER_COLUMNS_LEGACY =
            "id, username, password, alias, unit_kerja, role_id, role, created_at";
    private static final RowMapper<StoredUser> USER_ROW_MAPPER_LEGACY = (result, rowNumber) -> {
        int roleId = result.getInt("role_id");
        Integer nullableRoleId = result.wasNull() ? null : roleId;
        java.sql.Timestamp createdAt = result.getTimestamp("created_at");
        return new StoredUser(
                result.getLong("id"),
                result.getString("username"),
                result.getString("password"),
                null,
                result.getString("alias"),
                result.getString("unit_kerja"),
                null,
                nullableRoleId,
                result.getString("role"),
                true,
                false,
                createdAt == null ? null : createdAt.toLocalDateTime());
    };
    private static final String FIND_BY_USERNAME_KEY_LEGACY = """
            SELECT %s
            FROM sireva.users
            WHERE lower(trim(username)) = ?
            ORDER BY id
            """.formatted(USER_COLUMNS_LEGACY);

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<StoredUser> findAll() {
        return jdbcTemplate.query("SELECT " + USER_COLUMNS + " FROM sireva.users ORDER BY id", USER_ROW_MAPPER);
    }

    public List<StoredUser> findAllByUsernameKey(String normalizedUsernameKey) {
        if (normalizedUsernameKey == null || normalizedUsernameKey.isBlank()) {
            return List.of();
        }
        String key = normalizedUsernameKey.trim().toLowerCase();
        try {
            return jdbcTemplate.query(FIND_BY_USERNAME_KEY, USER_ROW_MAPPER, key);
        } catch (DataAccessException exception) {
            if (!isMissingUsersColumn(exception)) {
                throw exception;
            }
            return jdbcTemplate.query(FIND_BY_USERNAME_KEY_LEGACY, USER_ROW_MAPPER_LEGACY, key);
        }
    }

    private static boolean isMissingUsersColumn(DataAccessException exception) {
        String message = String.valueOf(exception.getMostSpecificCause().getMessage()).toLowerCase();
        if (!message.contains("does not exist")) {
            return false;
        }
        return message.contains("users")
                || message.contains("password_plain")
                || message.contains("must_change_password")
                || message.contains("is_active")
                || message.contains("unit_kerja_id");
    }

    public Optional<StoredUser> findByUsername(String username) {
        return findAllByUsernameKey(username == null ? "" : username.trim()).stream().findFirst();
    }

    public boolean existsByUsernameKey(String username, Long excludeUserId) {
        String key = username == null ? "" : username.trim().toLowerCase();
        if (key.isEmpty()) {
            return false;
        }
        if (excludeUserId == null) {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM sireva.users WHERE lower(trim(username)) = ?",
                    Integer.class,
                    key);
            return count != null && count > 0;
        }
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sireva.users WHERE lower(trim(username)) = ? AND id <> ?",
                Integer.class,
                key,
                excludeUserId);
        return count != null && count > 0;
    }

    public Optional<StoredUser> findById(long id) {
        List<StoredUser> matches = jdbcTemplate.query(
                "SELECT " + USER_COLUMNS + " FROM sireva.users WHERE id = ? LIMIT 1",
                USER_ROW_MAPPER,
                id);
        return matches.stream().findFirst();
    }

    public Optional<StoredUser> create(String username, String passwordHash, String alias, String unitKerja,
            Integer unitKerjaId, Integer roleId, String role, boolean active, boolean mustChangePassword) {
        List<StoredUser> created = jdbcTemplate.query("""
                INSERT INTO sireva.users (username, password, password_plain, alias, unit_kerja, unit_kerja_id, role_id, role, is_active, must_change_password)
                VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)
                RETURNING %s
                """.formatted(USER_COLUMNS), USER_ROW_MAPPER,
                username, passwordHash, alias, unitKerja, unitKerjaId, roleId, role, active, mustChangePassword);
        return created.stream().findFirst();
    }

    public Optional<StoredUser> update(Long id, String username, String alias, String unitKerja, Integer unitKerjaId,
            Integer roleId, String role, boolean active) {
        List<StoredUser> updated = jdbcTemplate.query("""
                UPDATE sireva.users
                SET username = ?, alias = ?, unit_kerja = ?, unit_kerja_id = ?,
                    role_id = ?, role = ?, is_active = ?
                WHERE id = ?
                RETURNING %s
                """.formatted(USER_COLUMNS), USER_ROW_MAPPER,
                username, alias, unitKerja, unitKerjaId, roleId, role, active, id);
        return updated.stream().findFirst();
    }

    public Optional<StoredUser> updateActiveStatus(long userId, boolean active) {
        List<StoredUser> updated = jdbcTemplate.query("""
                UPDATE sireva.users
                SET is_active = ?
                WHERE id = ?
                RETURNING %s
                """.formatted(USER_COLUMNS), USER_ROW_MAPPER, active, userId);
        return updated.stream().findFirst();
    }

    public Optional<StoredUser> applyPasswordReset(long userId, String passwordHash, boolean mustChangePassword) {
        List<StoredUser> updated = jdbcTemplate.query("""
                UPDATE sireva.users
                SET password = ?, password_plain = NULL, must_change_password = ?
                WHERE id = ?
                RETURNING %s
                """.formatted(USER_COLUMNS), USER_ROW_MAPPER, passwordHash, mustChangePassword, userId);
        return updated.stream().findFirst();
    }

    public boolean updatePasswordAfterUserChange(long userId, String passwordHash) {
        return jdbcTemplate.update("""
                UPDATE sireva.users
                SET password = ?, password_plain = NULL, must_change_password = false
                WHERE id = ?
                """, passwordHash, userId) > 0;
    }

    public Optional<String> findUnitKerjaName(Integer unitKerjaId) {
        return jdbcTemplate.queryForList("SELECT nama FROM sireva.unit_kerja WHERE id = ?", String.class, unitKerjaId)
                .stream().findFirst();
    }

    public Optional<Integer> findUnitKerjaLevel(Integer unitKerjaId) {
        if (unitKerjaId == null) {
            return Optional.empty();
        }
        return jdbcTemplate.queryForList("SELECT level FROM sireva.unit_kerja WHERE id = ?", Integer.class,
                unitKerjaId).stream().findFirst();
    }

    public void replaceUserRoleAssignment(long userId, Integer roleId, Integer unitKerjaId) {
        if (roleId == null || unitKerjaId == null) {
            return;
        }
        jdbcTemplate.update("DELETE FROM sireva.user_roles WHERE user_id = ?", userId);
        jdbcTemplate.update("""
                INSERT INTO sireva.user_roles (user_id, role_id, unit_kerja_id)
                VALUES (?, ?, ?)
                ON CONFLICT DO NOTHING
                """, userId, roleId, unitKerjaId);
    }

    public Optional<String> findRoleName(Integer roleId) {
        return jdbcTemplate.queryForList("SELECT nama_role FROM sireva.roles WHERE id = ?", String.class, roleId)
                .stream().findFirst();
    }

    public Optional<String> findRoleKode(Integer roleId) {
        return jdbcTemplate.queryForList("""
                SELECT COALESCE(
                    kode,
                    CASE id
                        WHEN 1 THEN 'super_admin'
                        WHEN 2 THEN 'pimpinan'
                        WHEN 3 THEN 'unit_kerja'
                        WHEN 4 THEN 'user_admin'
                        WHEN 5 THEN 'verifikator'
                        ELSE NULL
                    END
                )
                FROM sireva.roles
                WHERE id = ?
                """, String.class, roleId).stream().findFirst();
    }

    public boolean isRoleAllowedForUnit(Integer unitKerjaId, String roleKode) {
        List<String> allowed = jdbcTemplate.queryForList("""
                SELECT unnest(
                    COALESCE(
                        allowed_role_kodes,
                        ARRAY['pimpinan', 'unit_kerja']::text[]
                    )
                ) AS role_kode
                FROM sireva.unit_kerja
                WHERE id = ?
                """, String.class, unitKerjaId);
        return allowed.contains(roleKode);
    }

    public Optional<StoredUser> deleteById(Long id) {
        List<StoredUser> matches = jdbcTemplate.query(
                "SELECT " + USER_COLUMNS + " FROM sireva.users WHERE id = ?", USER_ROW_MAPPER, id);
        if (matches.isEmpty()) {
            return Optional.empty();
        }

        jdbcTemplate.update("DELETE FROM sireva.users WHERE id = ?", id);
        return matches.stream().findFirst();
    }
}
