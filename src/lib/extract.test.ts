import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import {
  decodeIfText,
  extractText,
  htmlToText,
  rtfToText,
  unsupportedReason,
} from "./extract.ts";

const file = (name: string, body: BlobPart, type = "") => new File([body], name, { type });

describe("extractText: known formats", () => {
  it("reads HTML as visible text, without scripts or markup", async () => {
    const html =
      "<html><head><title>T</title><style>p{color:red}</style></head><body><h1>Findings</h1><p>Setup took <b>one evening</b>.</p><script>alert(1)</script></body></html>";
    const text = await extractText(file("notes.html", html));
    expect(text).toContain("Findings");
    expect(text).toContain("Setup took one evening.");
    expect(text).not.toContain("alert");
    expect(text).not.toContain("color:red");
    expect(text).not.toContain("<");
  });

  it("reads RTF body text and skips font tables and metadata", async () => {
    const rtf =
      "{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}{\\f1 Times New Roman;}}{\\info{\\author Someone}}\\f0\\fs24 First line.\\par Second \\'e9t\\u233? line with \\{braces\\}.\\par}";
    const text = await extractText(file("interview.rtf", rtf));
    expect(text).toBe("First line.\nSecond été line with {braces}.");
    expect(text).not.toContain("Arial");
    expect(text).not.toContain("Someone");
  });

  it("reads OpenDocument text", async () => {
    const zip = new JSZip();
    zip.file("mimetype", "application/vnd.oasis.opendocument.text");
    zip.file(
      "content.xml",
      '<office:document-content><office:body><office:text><text:h>Heading</text:h><text:p>It felt like homework &amp; chores.</text:p></office:text></office:body></office:document-content>',
    );
    const buf = await zip.generateAsync({ type: "arraybuffer" });
    const text = await extractText(file("notes.odt", buf));
    expect(text).toBe("Heading\nIt felt like homework & chores.");
  });
});

describe("extractText: unknown extensions are sniffed", () => {
  it("reads any plain-text file whatever its extension", async () => {
    expect(await extractText(file("export.log", "line one\nline two"))).toBe("line one\nline two");
    expect(await extractText(file("config.yaml", "theme: dark\n"))).toBe("theme: dark");
    expect(await extractText(file("README", "No extension at all"))).toBe("No extension at all");
  });

  it("routes a PowerPoint file with the wrong extension to the PowerPoint reader", async () => {
    const zip = new JSZip();
    zip.file("[Content_Types].xml", "<Types/>");
    zip.file("ppt/slides/slide1.xml", "<p:sld><a:p><a:r><a:t>Week one felt like magic</a:t></a:r></a:p></p:sld>");
    const buf = await zip.generateAsync({ type: "arraybuffer" });
    const text = await extractText(file("deck.download", buf));
    expect(text).toContain("Week one felt like magic");
  });

  it("treats an HTML page saved without an .html extension as HTML", async () => {
    const text = await extractText(file("page.aspx", "<!DOCTYPE html><html><body><p>Hello there</p></body></html>"));
    expect(text).toBe("Hello there");
  });

  it("refuses binary data with an actionable message", async () => {
    const bytes = new Uint8Array([0x00, 0x01, 0x02, 0xff, 0xfe, 0x00, 0x10, 0x80, 0x00, 0x03]);
    await expect(extractText(file("blob.bin", bytes))).rejects.toThrow(/can't be read\. Export the content/);
  });
});

describe("extractText: formats we can't read say why", () => {
  it("explains audio and video", async () => {
    await expect(extractText(file("call.mp4", "x"))).rejects.toThrow(/Upload the transcript instead/);
    expect(unsupportedReason("m4a")).toMatch(/transcript/);
  });

  it("explains images and legacy Office formats", async () => {
    await expect(extractText(file("whiteboard.png", "x"))).rejects.toThrow(/Images can't be read yet/);
    await expect(extractText(file("old.doc", "x"))).rejects.toThrow(/Save it as \.docx/);
  });

  it("has no objection to ordinary formats", () => {
    expect(unsupportedReason("pdf")).toBeNull();
    expect(unsupportedReason("log")).toBeNull();
    expect(unsupportedReason("")).toBeNull();
  });
});

describe("helpers", () => {
  it("decodeIfText accepts UTF-8 and UTF-16 text and rejects binary", () => {
    const enc = new TextEncoder();
    expect(decodeIfText(enc.encode("héllo wörld").buffer as ArrayBuffer)).toBe("héllo wörld");
    const utf16 = new Uint8Array([0xff, 0xfe, 0x68, 0x00, 0x69, 0x00]);
    expect(decodeIfText(utf16.buffer)).toContain("hi");
    expect(decodeIfText(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8]).buffer)).toBeNull();
  });

  it("htmlToText keeps block breaks", () => {
    expect(htmlToText("<p>One</p><p>Two<br>Three</p>")).toBe("One\nTwo\nThree");
  });

  it("rtfToText drops ignorable destinations", () => {
    expect(rtfToText("{\\rtf1{\\*\\generator Riched20;}Hello\\tab world}")).toBe("Hello\tworld");
  });
});
