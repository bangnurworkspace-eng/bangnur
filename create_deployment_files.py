import os

# 1. vercel.json
vercel_json = """{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}"""
with open('vercel.json', 'w') as f:
    f.write(vercel_json)

# 2. .gitignore
gitignore = """node_modules
dist
.env
.env.local
coverage
.vscode
.idea
.DS_Store
"""
with open('.gitignore', 'w') as f:
    f.write(gitignore)

# 3. .env.example
env_example = """# Example Environment Variables
# If you add any API keys in the future, list them here:
# VITE_EXAMPLE_API_KEY=your_key_here
"""
with open('.env.example', 'w') as f:
    f.write(env_example)

# 4. .github/workflows/deploy.yml
os.makedirs('.github/workflows', exist_ok=True)
deploy_yml = """name: Build Check

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v4
    
    - name: Use Node.js 20
      uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'npm'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Build
      run: npm run build
"""
with open('.github/workflows/deploy.yml', 'w') as f:
    f.write(deploy_yml)

# 5. README.md
readme = """# Frontend React Application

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
"""
with open('README.md', 'w') as f:
    f.write(readme)

