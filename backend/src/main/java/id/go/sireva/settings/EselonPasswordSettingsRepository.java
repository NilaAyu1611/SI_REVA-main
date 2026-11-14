package id.go.sireva.settings;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class EselonPasswordSettingsRepository {
    static final String KEY_ESELON_I = "eselon_i";
    static final String KEY_ESELON_II = "eselon_ii";

    private final JdbcTemplate jdbcTemplate;

    public EselonPasswordSettingsRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, String> findAllAsMap() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT setting_key, password_value
                FROM sireva.eselon_password_setting
                """);
        return rows.stream().collect(Collectors.toMap(
                row -> String.valueOf(row.get("setting_key")),
                row -> String.valueOf(row.get("password_value"))));
    }

    public Optional<String> findPassword(String settingKey) {
        List<String> values = jdbcTemplate.queryForList(
                "SELECT password_value FROM sireva.eselon_password_setting WHERE setting_key = ? LIMIT 1",
                String.class,
                settingKey);
        return values.stream().findFirst().map(String::trim).filter(s -> !s.isEmpty());
    }

    public void upsert(String settingKey, String passwordValue) {
        jdbcTemplate.update("""
                INSERT INTO sireva.eselon_password_setting (setting_key, password_value, updated_at)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET password_value = EXCLUDED.password_value,
                    updated_at = CURRENT_TIMESTAMP
                """, settingKey, passwordValue);
    }
}
