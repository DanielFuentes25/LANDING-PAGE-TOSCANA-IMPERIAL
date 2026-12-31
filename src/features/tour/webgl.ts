interface NetworkHints {
  saveData?: boolean;
}

export function canRender3d(): boolean {
  const { connection } = navigator as Navigator & { connection?: NetworkHints };
  if (connection?.saveData) return false;
  try {
    const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
