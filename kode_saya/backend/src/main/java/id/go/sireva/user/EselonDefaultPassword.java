package id.go.sireva.user;

/**
 * Nilai seed bawaan jika tabel pengaturan belum ada / kosong.
 * Password operasional diambil dari {@code sireva.eselon_password_setting} (User Admin).
 */
public final class EselonDefaultPassword {
    public static final String ESELON_I = "veteran";
    public static final String ESELON_II = "Pejompongan";

    private EselonDefaultPassword() {
    }
}
