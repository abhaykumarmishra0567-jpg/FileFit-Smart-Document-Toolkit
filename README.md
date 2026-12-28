# FileFit

A browser-based toolkit for everyday image and PDF preparation. Resize, crop, convert and compress images; create PDFs from photos; merge, reorder, rotate, extract or render PDF pages. All processing is local.

Deploy the repository's main branch / (root) with GitHub Pages. For local testing, run `python -m http.server 8000` in this folder and open http://localhost:8000. The app is installable in supported browsers and works offline once its files are cached.

Image targets use 1 KB = 1024 bytes and are maximums, not exact sizes. PNG compression is lossless; optional resizing can help meet a target. Re-encoding images removes original embedded metadata; it is not a PDF metadata scrubber. Password-protected PDFs are not supported. PDF editing can invalidate digital signatures and may not preserve interactive forms or bookmarks. Review outputs before submitting official documents. Presets are examples; check each application's actual requirements.

Limits: 30 images, 30 MB per image, up to 48 MP input; 6000 px / 24 MP output; 20 PDFs, 40 MB each, up to 200 selected pages. PDF-to-image ZIP output is capped at 200 MB; available browser memory may impose lower limits.

PDF-lib and PDF.js are bundled with their respective licenses in vendor/.
