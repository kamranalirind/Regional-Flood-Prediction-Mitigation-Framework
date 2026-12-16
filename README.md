# Regional Flood Prediction and Mitigation Framework — Frontend (JavaScript)

This is the JavaScript version of the existing React + Vite frontend. The original UI, styling, page layout, components, chart components, icons, animations, and current demo interactions have been preserved. TypeScript source files were converted to JavaScript/JSX; this does not implement the backend or replace the existing demo data yet.

## Requirements
- Node.js (LTS recommended)
- npm

## Run locally

1. Open this folder in VS Code.
2. Open the terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL shown by Vite (the project is configured for port 3000).

## Production build

```bash
npm run build
```

The production files are generated in `dist/`.

## Main folders
- `src/App.jsx` — main application and page rendering
- `src/components/` — reusable UI components
- `src/lib/utils.js` — shared utility functions
- `src/index.css` — existing global styles

## Important
- This package contains the frontend only. The Node.js/Express backend will be developed separately.
- Login, dashboard values, prediction calculation, map points, charts, alerts, and settings are still demo/mock functionality until connected to the backend and real data.
- Do not delete the original frontend backup until you have run and checked this converted version on your computer.
