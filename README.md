# Bluesky Archive Viewer

A web-based viewer for Bluesky data exports (`repo.car` files). This tool allows you to browse your post history in a clean, archive-style interface, completely offline (locally).

## Features

- **CAR File Parsing**: Reads `repo.car` files directly in the browser using `@ipld/car`.
- **Feed View**: Displays posts grouped by date (Year/Month/Day) with reverse chronological sorting.
- **Rich Text Support**: Renders mention links, URLs, and other facets compliant with the AT Protocol.
- **Media Support**:
  - **Attached Images**: Displays images stored as blobs in the CAR file.
  - **Link Previews (OGP)**: Renders "embed cards" for external links, pulling thumbnail images directly from the archive.
- **Navigation**:
  - **Timeline Sidebar**: Filter posts by Year and Month.
  - **Calendar**: Interactive calendar with Monday-start, highlighting days with posts for easy navigation.
  - **URL Routing**: Deep link to specific dates (e.g., `/2023/10`).
  - **On This Day**: View all posts made on a specific month and day across all years (e.g., `/day/10-23`).
  - **Scroll-to-top**: Automatically jumps to the top when navigating between months.
- **Search**: Real-time text search to filter posts by content.
- **Analysis Dashboard**: Visualizes posting activity over time using interactive charts.

## Tech Stack

- **Framework**: React (Vite) + TypeScript
- **Parsing**: `@ipld/car`, `@ipld/dag-cbor`, `multiformats`
- **Routing**: `react-router-dom`
- **Styling**: Vanilla CSS
- **Visualization**: `recharts`

## Setup and Running

1. **Install Dependencies**
   ```bash
   npm install
   ```
   *Note: This project uses `vite-plugin-node-polyfills` to support IPFS/IPLD libraries in the browser.*

2. **Prepare your Data**
   
   Export your data from Bluesky (Settings -> Export Data) to get your `repo.car` file.
   
   Place the file in the `public` directory:
   ```
   public/repo.car
   ```

3. **Run Locally**
   ```bash
   npm run dev
   ```
   Open your browser to the URL shown (usually `http://localhost:5173`).

## Project Structure

- `src/utils/carParser.ts`: Core logic for parsing the CAR file, decoding CBOR blocks, and extracting posts/blobs.
- `src/components/`:
  - `RichText.tsx`: Handles rendering of text with facets (links, mentions).
  - `EmbedCard.tsx`: Renders external link previews (OGP).
  - `ImageEmbed.tsx`: Renders attached images.
  - `Calendar.tsx`: Renders the interactive calendar widget.
  - `Analysis.tsx`: Renders the analysis dashboard with charts.
  - `DayViewer.tsx`: Renders posts from the same month and day across all years.
- `src/App.tsx`: Main application logic, state management, search, and routing.

## Notes

- This is a client-side viewer. The `repo.car` file is fetched and processed entirely in your browser's memory.
- Large archives might take a few seconds to parse initially.
