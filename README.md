# FileFit — Smart Document Toolkit

A private, browser-based document and image toolkit by Abhay Kumar Mishra.

**Live site:** https://abhaykumarmishra0567-jpg.github.io/FileFit-Smart-Document-Toolkit/

FileFit supports local image compression and resizing, PDF page organization, extraction, splitting, rotation, image export, image-to-PDF, QR generation, PDF numbering and watermarks, simple annotations and forms, text extraction, Office text exports, keyword-based document analysis, and saved workflows. Search the tool directory to open each workspace.

## Run

Serve this folder over HTTP: `python -m http.server 8000`, then open http://localhost:8000. Deploy using GitHub Pages from main / root. No backend, API key or build step is required. The PWA works offline after the cache is populated.

## Limitations

- Image size requests are maximum targets, not exact byte counts. PDF compression can retain the original when a structural rewrite is larger; raster mode loses searchable text, forms, accessibility and signatures. Review compression and redaction results before use.
- Page organization uses explicit ranges, not a visual page-thumbnail editor. Page rotation, crop, numbering and edit coordinates are in PDF page space; crop is not redaction. Visual signatures are not certificate signatures. Redaction makes a new image-only document and checks that no extractable text remains; it does not preserve non-selected pages.
- DOCX/PPTX/XLSX/HTML import extracts readable text rather than reproducing Office layouts. PDF-to-DOCX exports text, PDF-to-PPTX exports raster page images, and spreadsheets use inferred rows that need review. PDF background may not be visible behind opaque page content.
- Intelligence features use deterministic keyword and extractive algorithms, not a generative AI model. English OCR uses bundled Tesseract.js assets (downloaded only on use); scanned text quality varies, and Hindi OCR is not bundled. No translation, standards-validated PDF/A, certificate signing, or PDF encryption engine is bundled. Unlock requires a valid password and exports a lossy raster copy. Bookmarks can be viewed or replaced with custom nested page links.
- Files are not uploaded. Speech synthesis uses browser/device voices; browser or OS behavior varies. QR codes support up to 106 UTF-8 bytes, error correction L. QR colors need sufficient contrast.
- Limit each upload to 40 MB, 20 files per document tool, and at most 200 selected pages where applicable. Large inputs may exceed browser memory. Page comparison, classification, duplicate detection and invoice extraction are heuristic. Metadata removal covers common fields; it is not a forensic data scrub.

Bundled PDF-lib and PDF.js dependencies and licenses are in vendor/. Tesseract.js, WASM and English model licenses are in ocr/.
