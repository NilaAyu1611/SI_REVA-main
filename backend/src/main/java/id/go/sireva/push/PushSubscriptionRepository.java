package id.go.sireva.push;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PushSubscriptionRepository {

    private final JdbcTemplate jdbcTemplate;

    public PushSubscriptionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void upsert(long userId, String endpoint, String p256dh, String auth, String userAgent) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT (user_id, endpoint) DO UPDATE SET
                            p256dh = EXCLUDED.p256dh,
                            auth = EXCLUDED.auth,
                            user_agent = EXCLUDED.user_agent
                        """,
                userId,
                endpoint,
                p256dh,
                auth,
                userAgent);
    }

    public int delete(long userId, String endpoint) {
        return jdbcTemplate.update(
                """
                        DELETE FROM sireva.push_subscriptions
                        WHERE user_id = ? AND endpoint = ?
                        """,
                userId,
                endpoint);
    }

    public void deleteById(long id) {
        jdbcTemplate.update("DELETE FROM sireva.push_subscriptions WHERE id = ?", id);
    }

    public boolean hasAnyForUser(long userId) {
        Long n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sireva.push_subscriptions WHERE user_id = ?",
                Long.class,
                userId);
        return n != null && n > 0;
    }

    public List<PushSubscriptionRow> listForUser(long userId) {
        return jdbcTemplate.query(
                """
                        SELECT id, user_id, endpoint, p256dh, auth
                        FROM sireva.push_subscriptions
                        WHERE user_id = ?
                        """,
                (rs, rowNum) -> new PushSubscriptionRow(
                        rs.getLong("id"),
                        rs.getLong("user_id"),
                        rs.getString("endpoint"),
                        rs.getString("p256dh"),
                        rs.getString("auth")),
                userId);
    }

    public record PushSubscriptionRow(long id, long userId, String endpoint, String p256dh, String auth) {
    }
}