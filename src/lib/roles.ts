export function isOwner(role: string) {
  return role === "OWNER";
}

export function isReception(role: string) {
  return role === "RECEPTION";
}

export function canSeeClinical(role: string) {
  return !isReception(role);
}

export function roleLabel(role: string) {
  if (role === "RECEPTION") return "receptionist";
  if (role === "OWNER") return "owner";
  return role.toLowerCase();
}

const OWNER_DESK_PREFIXES = ["/desk/reports", "/desk/office", "/desk/settings", "/desk/admin"];

export function deskPathAllowed(role: string, path: string) {
  if (!isReception(role)) return true;
  return !OWNER_DESK_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

const CLINICAL_FILE_PARTS = ["/notes", "/rx", "/plans", "/procedures", "/files", "/timeline"];

export function patientPathAllowed(role: string, path: string) {
  if (!isReception(role)) return true;
  return !CLINICAL_FILE_PARTS.some((part) => path.includes(part));
}
