# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## What changed in the redesign
- New navy sidebar / top bar layout (mobile: bottom bar).
- **OCR works without a server**: images are read in the browser (Tesseract), PDFs use their text layer or OCR. Engine files live in `public/ocr`. If the Python backend is running it is used first.
- **Documents are stored as real files**: on the server in `backend/uploads` (metadata + OCR text in the `documents` table), or in the browser (IndexedDB) when offline. Records only keep a small reference.
- Claims have a clear process (Prepare → Send → Review → Decision → Fix → Done). Status is updated by the user; WarrantyEase gets no live updates from brands.
- Backend starts clean. Sample records only with `WARRANTYEASE_DEMO_DATA=1`.
