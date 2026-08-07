# Frontend React Application

This is a production-ready client-side React application built with Vite and Tailwind CSS.

## Project Overview

This application functions as an inventory and resource management dashboard. It uses local storage via a mocked API layer to demonstrate functionality without requiring a backend server. All features operate entirely client-side.

## Features
- Complete single-page application (SPA) functionality
- Fully client-side mock API powered by localStorage
- Responsive UI design built with Tailwind CSS
- Data visualization charts powered by Recharts

## Installation

```bash
git clone <your-repository-url>
cd <repository-name>
npm install
```

## Running Locally

To start the development server:
```bash
npm run dev
```

To build for production:
```bash
npm run build
```

To preview the production build locally:
```bash
npm run preview
```

## Environment Variables

Check `.env.example` for environment configuration. Currently, the application runs without needing external API keys. When adding API keys, prefix them with `VITE_`.

## Vercel Deployment

This project is optimized for one-click deployment on Vercel.

1. Push your code to GitHub.
2. Go to Vercel, click **Add New Project**.
3. Import the repository.
4. Leave the default settings (Vercel automatically detects the Vite framework and reads `vercel.json`).
5. Click **Deploy**.

## Troubleshooting

- **Routing Issues on Refresh**: Ensure you use the provided `vercel.json` file which contains rewrite rules pointing `/(.*)` to `/index.html` for client-side routing.
- **Data Not Saving**: Because the backend is mocked locally using `localStorage`, data is tied to the specific browser and device being used.

## Build Commands
- **Dev**: `npm run dev`
- **Build**: `npm run build`
- **Preview**: `npm run preview`
