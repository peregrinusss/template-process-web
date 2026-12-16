import JSZip from "jszip";

const wordNamespace =
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const strictWordNamespace = "http://purl.oclc.org/ooxml/wordprocessingml/main";

export async function readListing(file: File): Promise<string> {
  if (!/\.docx$/i.test(file.name)) {
    throw new Error("Выберите документ Word в формате .docx.");
  }

  let document: Document;
  try {
    const archive = await JSZip.loadAsync(await file.arrayBuffer());
    const xml = await archive.file("word/document.xml")?.async("string");
    if (!xml) throw new Error();
    document = new DOMParser().parseFromString(xml, "application/xml");
  } catch {
    throw new Error(
      "Не удалось открыть документ Word. Проверьте файл и попробуйте снова.",
    );
  }

  const namespace = document.documentElement.namespaceURI;
  if (namespace !== wordNamespace && namespace !== strictWordNamespace) {
    throw new Error("Не удалось прочитать содержимое документа Word.");
  }
  const body = document.getElementsByTagNameNS(namespace, "body")[0];
  if (!body) throw new Error("Не удалось прочитать содержимое документа Word.");

  function readText(element: Element): string {
    if (element.namespaceURI === namespace) {
      switch (element.localName) {
        case "t":
          return element.textContent ?? "";
        case "tab":
          return "\t";
        case "br":
        case "cr":
          return "\n";
        case "del":
        case "p":
          return "";
      }
    }
    return Array.from(element.children, readText).join("");
  }

  const listing = Array.from(
    body.getElementsByTagNameNS(namespace, "p"),
    (paragraph) => Array.from(paragraph.children, readText).join(""),
  ).join("\n");
  if (!listing.trim()) throw new Error("В документе нет текста для листинга.");
  return listing;
}
