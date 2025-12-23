export function useIsAdmin(): boolean {
  const token = localStorage.getItem("token");
  if (!token) return false;

  try {
    const payloadPart = token.split(".")[1];
    const json = atob(payloadPart);
    const payload = JSON.parse(json);
    // предполагаем, что в payload есть поле role: 'admin' | 'operator' | ...
    return payload.role === "admin";
  } catch {
    return false;
  }
}