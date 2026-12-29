# Change Request: `@amec/webasset` — Support App-Level Permissions (`res.permissions`)

**Target Package:** `@amec/webasset`  
**Related Backend:** `api` (`AuthService.validateUser` / `AuthService.directLogin` now return `permissions: Record<string, 'OWN' | 'DEPT' | 'DIV' | 'ALL'>`)  
**Backward Compatibility:** 100% — apps that do not read `permissions` continue working without any changes.

---

## 1. Objective

Persist `res.permissions` returned by `directlogin()` into IndexedDB (`userAuth`) alongside `menu` and `group`, and expose lightweight helpers (`getPermissions`, `can`, `canAll`, `scopeOf`, `applyPermissionUi`) so every AMEC web app can enforce action-level & field-level permissions with **0 extra HTTP requests**.

---

## 2. Required Changes in `@amec/webasset`

### File 1: `src/js/indexDB/userAuth.js`

1. Add `permissions` object store to `schemaApp` *(Note: `openAppDatabase()` already uses `generateSchemaHash(schemaApp)` to auto-increment `dbVersion`)*:
```js
const schemaApp = [
  { name: "group", keyPath: "id", indexes: [] },
  { name: "menu", keyPath: "id", indexes: [] },
  { name: "permissions", keyPath: "id", indexes: [] },
];
```

2. Add CRUD helpers matching `setGroup` / `getGroup` / `deleteGroup`:
```js
// Permissions
export async function setPermissions(id, data) {
  const db = await openAppDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("permissions", "readwrite");
    const store = transaction.objectStore("permissions");
    const request = store.put({ id, data: data || {} });
    request.onsuccess = () => resolve("Permissions saved successfully");
    request.onerror = () => reject("Failed to save permissions");
  });
}

export async function getPermissions(id) {
  const db = await openAppDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("permissions", "readonly");
    const store = transaction.objectStore("permissions");
    const request = store.get(id);
    request.onsuccess = (e) => resolve(e.target.result || null);
    request.onerror = () => reject("Failed to fetch permissions");
  });
}

export async function deletePermissions(id) {
  const db = await openAppDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("permissions", "readwrite");
    const store = transaction.objectStore("permissions");
    const request = store.delete(id);
    request.onsuccess = () => resolve("Permissions deleted successfully");
    request.onerror = () => reject("Failed to delete permissions");
  });
}
```

3. Re-export `setPermissions`, `getPermissions`, `deletePermissions` from `src/js/indexDB/index.js`.

---

### File 2: `src/js/authen.js`

1. Import `setPermissions, deletePermissions` from `./indexDB/userAuth.js`.
2. Right after `setGroup(indexedDBID, group);` in `initAuthen()`, store `res.permissions`:
```js
res = await directlogin(empno, appid);
group = res.appgroup;
info = res.appuser;
menu = res.auth;
setMenu(indexedDBID, menu);
setGroup(indexedDBID, group);
setPermissions(indexedDBID, res.permissions || {});
```
3. Inside `clearAuth(id)`, clear permissions alongside `menu` and `group`:
```js
await deletePermissions(id);
```

---

### File 3 (Optional — Recommended): `src/js/permission.js` + `package.json`

Add a shared client helper exported as `@amec/webasset/permission`:

```js
// src/js/permission.js
import { getPermissions as getPermissionsFromDb } from "./indexDB/userAuth.js";

let cachedPermissions = {};

export async function loadPermissions(indexedDBID) {
  const record = await getPermissionsFromDb(indexedDBID);
  cachedPermissions = record?.data || {};
  return cachedPermissions;
}

export const getCachedPermissions = () => cachedPermissions;
export const can = (...keys) => keys.flat().some((k) => Boolean(cachedPermissions[k]));
export const canAll = (...keys) => keys.flat().every((k) => Boolean(cachedPermissions[k]));
export const scopeOf = (key) => cachedPermissions[key] || null; // 'OWN' | 'DEPT' | 'DIV' | 'ALL'

export function applyPermissionUi(root = document) {
  root.querySelectorAll("[data-perm]").forEach((el) => {
    const keys = (el.getAttribute("data-perm") || "").split(",").map((s) => s.trim()).filter(Boolean);
    el.classList.toggle("hidden", !can(keys));
  });
  root.querySelectorAll("[data-perm-all]").forEach((el) => {
    const keys = (el.getAttribute("data-perm-all") || "").split(",").map((s) => s.trim()).filter(Boolean);
    el.classList.toggle("hidden", !canAll(keys));
  });
}
```

In `package.json` → `"exports"`:
```json
"./permission": "./src/js/permission.js"
```

---

## 3. Verification Checklist for `@amec/webasset` Team

- [ ] Login on an existing app that has **no** rows in `DOCINV.APP_PERMISSIONS` → `res.permissions` is `{}` and IndexedDB upgrades cleanly without errors.
- [ ] Login on Procurement (`APP_ID`) with permissions configured → DevTools → Application → IndexedDB → `userAuth` → `permissions` contains `{ id: "<appid>-<empno>", data: { "vendor:read_basic": "ALL", ... } }`.
- [ ] Logout (`#delete-cookie` / `.logout`) → `permissions` entry is removed from IndexedDB.
- [ ] Run `npm update @amec/webasset` in consumer apps (`procurement`, `itadmin`, etc.) and verify `can()` / `applyPermissionUi()` work without extra API calls.
