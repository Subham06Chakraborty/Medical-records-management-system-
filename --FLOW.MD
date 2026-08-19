# TRACEABILITY FLOW

This document tracks how execution actually travels between files, functions, and modules to maintain a clear picture of what calls what, in what order, and what is currently being modified.

## WHY IT MATTERS
Bugs live in the gaps between files. If you can't see the flow, you can't see where it breaks - and neither can the AI.

---

## CURRENT MODIFICATION PATH

*(Update this section whenever modifying a flow across multiple files. Keep it accurate to the current task.)*

### Current Focus:
*(Empty - specify what you are currently working on here)*

### Trace:
1. **[Entry Point File] -> `Function()`**
   - What it does and what it calls next.
2. **[Next File] -> `NextFunction()`**
   - What happens here.

---

## Example Flow: Doctor Loading Patients List
**Entry Point:** `public/js/doctor/patients.js` -> `init()`

1. **`patients.js: init()`**
   - Calls `router.js: initRouteGuard()` to ensure the user is logged in and is a doctor.
   - Calls `ui.js: updateSidebarUser()` and `initSidebar()` to configure the sidebar.
   - Calls `modal.js: initModalCloseButtons()`.
   - Calls `patients.js: loadPatients()` to fetch data.
2. **`patients.js: loadPatients()`**
   - Updates the container with a loading skeleton.
   - Calls `api.js: queryCollection('appointments')` to retrieve appointments for the current doctor.
   - Extracts unique patients from the appointment results.
   - Calls `patients.js: renderPatients()` to construct the DOM.
3. **`patients.js: renderPatients()`**
   - If empty: calls `ui.js: renderEmptyState()`.
   - If populated: uses `ui.js: getInitials()` and `formatDate()` to construct the patient cards and binds `viewPatient(uid)` click handlers.
