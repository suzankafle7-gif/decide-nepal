# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview
This is the Decide Nepal application - a mobile-first web app inspired by "Decide With Me" localized for Nepal. The app allows users to ask real people for help with everyday decisions and vote on community polls.

## Key Features
- Mobile-first responsive design optimized for smartphones
- No login required to vote - anyone can participate immediately
- Community-driven polls with categories (Fashion, Food & Hangouts, Tech, College/Career, Everyday)
- Polls can include photos with each option
- Demographic tracking (age group and city) after voting
- Public feed with category/city filters
- Pre-seeded sample polls for immediate engagement
- Moderation features with reporting system

## Architecture & Tech Stack
- Frontend: React + Vite + Tailwind CSS + React Router DOM + Lucide Icons
- Backend: Supabase integration (`@supabase/supabase-js`)
- Data Layer: Hybrid approach using Supabase when available, falling back to localStorage
- Image Processing: Client-side HTML5 Canvas compression

## Folder Structure
- `src/` - Main source code directory
- `src/components/` - Reusable React components
- `src/pages/` - Page-level components 
- `src/lib/` - Utility libraries and data layer
- `public/` - Static assets
- `supabase/` - Database schema and configuration

## Data Layer
- Uses Supabase with tables: polls, poll_options, votes, reports
- RLS policies for data access control
- Storage bucket for poll-images
- Fallback to localStorage with pre-seeded Nepal polls when Supabase is unavailable

## Deployment
- Netlify-ready with SPA redirect rules in netlify.toml
- Environment variables for Supabase configuration