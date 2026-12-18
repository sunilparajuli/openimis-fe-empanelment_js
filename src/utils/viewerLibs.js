// The libraries of the document preview, loaded the first time a document is shown: pinned versions from a CDN, each
// checked against its integrity hash; nothing is added to the bundle of the module.
//  - pdf.js draws the pages of a PDF on canvases (the same version as the claim module)
//  - SheetJS reads an Excel list; its rows are shown in a table (never as HTML)

const PDFJS_VERSION = "2.16.105";
const PDFJS_BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;
const PDFJS_INTEGRITY = "sha384-uLiAv4VcjM5H2Jsqzl8EajEaxPugj1CIzQaCjQ8c5//vC+elhxO5pZfXGxoLQi1W";

const SHEETJS_URL = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
const SHEETJS_INTEGRITY = "sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT";

const loading = {};

const loadScript = (key, src, integrity, ready) => {
  const lib = ready();
  if (lib) return Promise.resolve(lib);
  if (!loading[key]) {
    loading[key] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.integrity = integrity;
      script.crossOrigin = "anonymous";
      script.onload = () => resolve(ready());
      script.onerror = () => {
        loading[key] = null; // a later try may succeed (offline, blocked)
        reject(new Error(`${key} could not be loaded`));
      };
      document.head.appendChild(script);
    });
  }
  return loading[key];
};

export const loadPdfJs = () =>
  loadScript("pdf.js", `${PDFJS_BASE}/pdf.min.js`, PDFJS_INTEGRITY, () => {
    if (!window.pdfjsLib) return null;
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`;
    return window.pdfjsLib;
  });

export const loadSheetJs = () => loadScript("SheetJS", SHEETJS_URL, SHEETJS_INTEGRITY, () => window.XLSX || null);

const EXTENSION = (name) => (name || "").toLowerCase().split(".").pop();

/** pdf, image, excel or other: from the name of the file (the store keeps its extension). */
export const documentKind = (doc) => {
  const ext = EXTENSION(doc?.originalName);
  if (ext === "pdf") return "pdf";
  if (["jpg", "jpeg", "png"].includes(ext)) return "image";
  if (["xlsx", "xls"].includes(ext)) return "excel";
  return "other";
};
