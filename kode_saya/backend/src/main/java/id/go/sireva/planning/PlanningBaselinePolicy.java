package id.go.sireva.planning;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Aturan akses baseline perencanaan. */
public final class PlanningBaselinePolicy {

    private PlanningBaselinePolicy() {}

    public static void assertAdminMayApprove(Long approverUserId, Long lastBaselineEditorId) {
        if (approverUserId == null || lastBaselineEditorId == null) {
            return;
        }
        if (approverUserId.longValue() == lastBaselineEditorId.longValue()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Super admin tidak boleh menyetujui usulan yang terakhir diedit baseline-nya.");
        }
    }

    public static void assertAdminMaySetStatusApproved(boolean baselineChanged, String status, boolean adminEdit) {
        if (!adminEdit || !baselineChanged) {
            return;
        }
        if ("approved".equals(status)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Setelah mengubah baseline, gunakan status Diusulkan atau biarkan verifikator yang menyetujui.");
        }
    }
}