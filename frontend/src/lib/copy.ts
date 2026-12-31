// Copy text reliably on both https and plain http pages.
// The async Clipboard API only exists in secure contexts, so plain http
// deployments fall back to the legacy execCommand method.
export async function copyTextToClipboard(
  text: string
): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard?.writeText
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy method below.
    }
  }

  try {
    const area = document.createElement("textarea");

    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.opacity = "0";

    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);

    const succeeded = document.execCommand("copy");

    document.body.removeChild(area);

    return succeeded;
  } catch {
    return false;
  }
}
