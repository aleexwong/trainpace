/** True on phones and tablets that can hand a PDF to the system share sheet. */
function canSharePdf(): boolean {
  if (!window.matchMedia("(pointer: coarse)").matches || !navigator.canShare) return false;
  return navigator.canShare({ files: [new File([""], "band.pdf", { type: "application/pdf" })] });
}

const toFile = (pdf: string, name: string) => new File([pdf], name, { type: "application/pdf" });

function toUrl(file: File): string {
  const url = URL.createObjectURL(file);
  // Browsers read the file after this returns, and a print dialog can stay open.
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000);
  return url;
}

function download(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

export function savePdf(pdf: string, name: string) {
  download(toUrl(toFile(pdf, name)), name);
}

/**
 * Phone: the system share sheet, which holds Print.
 * Computer: the print dialog. Anything else: a download.
 */
export async function printPdf(pdf: string, name: string): Promise<void> {
  const file = toFile(pdf, name);
  if (canSharePdf()) {
    try {
      return await navigator.share({ files: [file] });
    } catch (error) {
      // The runner closed the sheet, or tapped twice and it is already open.
      if (["AbortError", "InvalidStateError"].includes((error as Error).name)) return;
    }
  }

  const url = toUrl(file);
  const isPhone = window.matchMedia("(pointer: coarse)").matches;
  if (isPhone || !navigator.pdfViewerEnabled) return download(url, name);

  document.getElementById("pace-band-print")?.remove();
  const frame = document.createElement("iframe");
  frame.id = "pace-band-print";
  frame.title = "Pace band to print";
  // Not display:none, which stops some browsers from printing the frame.
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.onload = () => {
    try {
      frame.contentWindow!.print();
    } catch {
      download(url, name);
    }
  };
  frame.src = url;
  document.body.append(frame);
}
