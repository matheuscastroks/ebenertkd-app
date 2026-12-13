export function profileAvatarUrl(preferences?: string | null) {
  if (!preferences) return undefined;
  try {
    const fileId: unknown = JSON.parse(preferences)?.avatar_file_id;
    return typeof fileId === "string" && fileId ? `/api/profile/avatar/${encodeURIComponent(fileId)}` : undefined;
  } catch {
    return undefined;
  }
}
