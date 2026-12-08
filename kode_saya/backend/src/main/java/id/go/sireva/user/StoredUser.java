package id.go.sireva.user;

import java.time.LocalDateTime;

public record StoredUser(
                Long id,
                String username,
                String passwordHash,
                String passwordPlain,
                String alias,
                String unitKerja,
                Integer unitKerjaId,
                Integer roleId,
                String role,
                boolean active,
                boolean mustChangePassword,
                LocalDateTime createdAt) {
}