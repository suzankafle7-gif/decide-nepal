# Decide Nepal

A mobile-first web app inspired by "Decide With Me" localized for Nepal. The app allows users to ask real people for help with everyday decisions and vote on community polls.

## Features

- Mobile-first responsive design optimized for smartphones
- No login required to vote - anyone can participate immediately
- Community-driven polls with categories (Fashion, Food & Hangouts, Tech, College/Career, Everyday)
- Polls can include photos with each option
- Demographic tracking (age group and city) after voting
- Public feed with category/city filters
- Pre-seeded sample polls for immediate engagement
- Moderation features with reporting system

## Development Setup

1. Clone the repository
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Access the application at http://localhost:5173

## Tech Stack

- Frontend: React + Vite + Tailwind CSS + React Router DOM + Lucide Icons
- Backend: Supabase integration (`@supabase/supabase-js`)
- Data Layer: Hybrid approach using Supabase when available, falling back to localStorage
- Image Processing: Client-side HTML5 Canvas compression

## Deployment

The application is Netlify-ready with SPA redirect rules in netlify.toml.