package id.go.sireva.pemantauanlaporanversi;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashSet;
import java.util.TreeMap;

import com.fasterxml.jackson.databind.JsonNode;

final class PemantauanLaporanCompare {
    private static final List<String> TEXT_FIELDS = List.of(
            "analisa",
            "analisaPencapaian",
            "analisaPermasalahan",
            "rencanaTindakLanjut",
            "linkReferensi",
            "catatanVerifikator",
            "usulanTargetAlasan");
    private static final List<String> SCALAR_FIELDS = List.of(
            "targetPkDisetujui",
            "realisasi",
            "usulanTargetTahunDepan",
            "status");

    private PemantauanLaporanCompare() {
    }

    static List<Map<String, Object>> diffSnapshots(JsonNode leftSnap, JsonNode rightSnap) {
        Map<String, JsonNode> leftRows = indexRows(leftSnap);
        Map<String, JsonNode> rightRows = indexRows(rightSnap);
        LinkedHashSet<String> keys = new LinkedHashSet<>();
        keys.addAll(leftRows.keySet());
        keys.addAll(rightRows.keySet());

        List<Map<String, Object>> out = new ArrayList<>();
        for (String key : keys) {
            JsonNode l = leftRows.get(key);
            JsonNode r = rightRows.get(key);
            if (l == null && r != null) {
                out.add(rowChange(key, "added", null, r));
            } else if (l != null && r == null) {
                out.add(rowChange(key, "removed", l, null));
            } else if (l != null) {
                out.addAll(diffRow(key, l, r));
            }
        }
        out.sort(Comparator.comparing(m -> String.valueOf(m.get("path"))));
        return out;
    }

    private static List<Map<String, Object>> diffRow(String rowKey, JsonNode left, JsonNode right) {
        List<Map<String, Object>> changes = new ArrayList<>();
        boolean any = false;
        for (String field : SCALAR_FIELDS) {
            String lv = textAt(left, field);
            String rv = textAt(right, field);
            if (!lv.equals(rv)) {
                any = true;
                changes.add(fieldChange(rowKey + "." + field, "modified", lv, rv));
            } else if (!lv.isEmpty()) {
                changes.add(fieldChange(rowKey + "." + field, "unchanged", lv, rv));
            }
        }
        for (String field : TEXT_FIELDS) {
            String lv = textAt(left, field);
            String rv = textAt(right, field);
            if (!lv.equals(rv)) {
                any = true;
                changes.add(fieldChange(rowKey + "." + field, "modified", lv, rv));
            } else if (!lv.isEmpty()) {
                changes.add(fieldChange(rowKey + "." + field, "unchanged", lv, rv));
            }
        }
        diffAnalisisCapaian(rowKey, left, right, changes);
        diffCapaianAksi(rowKey, left, right, changes);
        if (!any && changes.isEmpty()) {
            changes.add(fieldChange(rowKey, "unchanged", "—", "—"));
        }
        return changes;
    }

    private static void diffAnalisisCapaian(String rowKey, JsonNode left, JsonNode right, List<Map<String, Object>> changes) {
        JsonNode la = left.get("analisisCapaianKinerja");
        JsonNode ra = right.get("analisisCapaianKinerja");
        int max = Math.max(sizeOf(la), sizeOf(ra));
        for (int i = 0; i < max; i++) {
            String lv = textAtIndex(la, i);
            String rv = textAtIndex(ra, i);
            String path = rowKey + ".analisisCapaianKinerja[" + i + "]";
            if (lv.isEmpty() && !rv.isEmpty()) {
                changes.add(fieldChange(path, "added", "", rv));
            } else if (!lv.isEmpty() && rv.isEmpty()) {
                changes.add(fieldChange(path, "removed", lv, ""));
            } else if (!lv.equals(rv)) {
                changes.add(fieldChange(path, lv.isEmpty() ? "added" : rv.isEmpty() ? "removed" : "modified", lv, rv));
            } else if (!lv.isEmpty()) {
                changes.add(fieldChange(path, "unchanged", lv, rv));
            }
        }
    }

    private static void diffCapaianAksi(String rowKey, JsonNode left, JsonNode right, List<Map<String, Object>> changes) {
        Map<String, JsonNode> lMap = capaianById(left.get("capaianAksi"));
        Map<String, JsonNode> rMap = capaianById(right.get("capaianAksi"));
        TreeMap<String, JsonNode> ids = new TreeMap<>();
        ids.putAll(lMap);
        ids.putAll(rMap);
        for (String id : ids.keySet()) {
            JsonNode l = lMap.get(id);
            JsonNode r = rMap.get(id);
            String base = rowKey + ".capaianAksi." + id;
            if (l == null && r != null) {
                changes.add(fieldChange(base, "added", "", nodeSummary(r)));
            } else if (l != null && r == null) {
                changes.add(fieldChange(base, "removed", nodeSummary(l), ""));
            } else if (l != null) {
                String lu = textAt(l, "uraian") + " | " + textAt(l, "capaian");
                String ru = textAt(r, "uraian") + " | " + textAt(r, "capaian");
                if (!lu.equals(ru)) {
                    changes.add(fieldChange(base, "modified", lu, ru));
                } else if (!lu.equals(" | ")) {
                    changes.add(fieldChange(base, "unchanged", lu, ru));
                }
            }
        }
    }

    private static Map<String, JsonNode> capaianById(JsonNode arr) {
        Map<String, JsonNode> map = new LinkedHashMap<>();
        if (arr == null || !arr.isArray()) {
            return map;
        }
        for (JsonNode n : arr) {
            String id = textAt(n, "id");
            if (id.isEmpty()) {
                id = "line-" + map.size();
            }
            map.put(id, n);
        }
        return map;
    }

    private static Map<String, JsonNode> indexRows(JsonNode snap) {
        Map<String, JsonNode> map = new LinkedHashMap<>();
        if (snap == null || !snap.has("rows") || !snap.get("rows").isArray()) {
            return map;
        }
        Iterator<JsonNode> it = snap.get("rows").elements();
        while (it.hasNext()) {
            JsonNode row = it.next();
            String level = textAt(row, "level");
            String recordId = textAt(row, "recordId");
            if (recordId.isEmpty()) {
                recordId = textAt(row, "record_id");
            }
            if (level.isEmpty() || recordId.isEmpty()) {
                continue;
            }
            map.put(level + ":" + recordId, row);
        }
        return map;
    }

    private static Map<String, Object> rowChange(String key, String kind, JsonNode left, JsonNode right) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("path", key);
        m.put("kind", kind);
        m.put("left", left == null ? null : nodeSummary(left));
        m.put("right", right == null ? null : nodeSummary(right));
        return m;
    }

    private static Map<String, Object> fieldChange(String path, String kind, String left, String right) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("path", path);
        m.put("kind", kind);
        m.put("left", left);
        m.put("right", right);
        return m;
    }

    private static String nodeSummary(JsonNode n) {
        String level = textAt(n, "level");
        String recordId = textAt(n, "recordId");
        if (recordId.isEmpty()) {
            recordId = textAt(n, "record_id");
        }
        return level + "/" + recordId;
    }

    private static String textAt(JsonNode n, String field) {
        if (n == null || !n.has(field) || n.get(field).isNull()) {
            return "";
        }
        JsonNode v = n.get(field);
        if (v.isTextual()) {
            return v.asText().trim();
        }
        return v.asText("").trim();
    }

    private static String textAtIndex(JsonNode arr, int i) {
        if (arr == null || !arr.isArray() || i >= arr.size()) {
            return "";
        }
        JsonNode v = arr.get(i);
        return v.isNull() ? "" : v.asText().trim();
    }

    private static int sizeOf(JsonNode arr) {
        return arr != null && arr.isArray() ? arr.size() : 0;
    }
}