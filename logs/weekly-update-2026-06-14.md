# Weekly Auto-Update — 2026-06-14

## Summary

| Component | Status |
|-----------|--------|
| apt | ✅ 92 package(s) upgraded |
| ollama | ❌ Update to 0.30.8 FAILED — rolled back |
| models | ⚠️ 0 local model(s) refreshed |
| npm | ❌ Update had errors (see log) |
| agentmemory | ✅ Updated + healthy (:3111, canonical PMF engine) |
| memory | ✅ Vault: 5,483 notes, one umbrella (PMF) |
| pip (apple-venv) | ⚠️ 21 package(s) outdated — review manually |

## Action Items

- **ollama**: Investigate why 0.30.8 upgrade failed. Check if the rollback landed on a clean version and re-attempt when stable build is available.
- **npm**: Pull the npm update error log and resolve before next cycle.
- **pip (apple-venv)**: Manually review and selectively upgrade the 21 outdated packages. Pin any that can't be safely updated.
