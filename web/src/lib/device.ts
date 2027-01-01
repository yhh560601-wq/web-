const DEVICE_STORAGE_KEY = "shijian:device:v1";
const DEVICE_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

let memoryDeviceId: string | null = null;

function createDeviceId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // 继续使用降级方案。
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  const timePart = Date.now().toString(36);
  return `device-${timePart}-${randomPart}`.slice(0, 48);
}

export function getDeviceId(): string {
  if (memoryDeviceId) return memoryDeviceId;
  try {
    const existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && DEVICE_PATTERN.test(existing)) {
      memoryDeviceId = existing;
      return existing;
    }
    const created = createDeviceId();
    window.localStorage.setItem(DEVICE_STORAGE_KEY, created);
    memoryDeviceId = created;
    return created;
  } catch {
    memoryDeviceId = createDeviceId();
    return memoryDeviceId;
  }
}
