# Decide Nepal

A community polling platform for Nepal where users can create polls, vote on topics, and engage with their community.

## Features

- Create polls with multiple options
- Vote on existing polls
- View poll results and breakdowns
- Filter polls by category and city
- Responsive design for all devices
- Image support for polls

## Image Upload Feature

This application now supports image uploads for polls! Users can add images to their polls to make them more engaging.

### How It Works

1. **Image Selection**: When creating a new poll, users can select an image from their device
2. **Image Validation**: 
   - Only JPEG, PNG, or WebP files are accepted
   - Maximum file size is 10MB
3. **Image Compression**: Images are automatically compressed to optimize loading times while maintaining quality
4. **Storage**: Images are stored in Supabase Storage with public URLs for easy access

### Technical Implementation

The image upload feature uses:
- Supabase Storage for secure image storage
- Client-side image compression to maintain performance 
- Responsive preview of selected images
- Proper error handling and validation

### Requirements

- Supabase project with Storage enabled
- Environment variables configured:
  - `VITE_SUPABASE_URL` - Your Supabase project URL
  - `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

### Development

To run the development server:

```bash
npm run dev
```

To build for production:

```bash
npm run build
```

### Environment Variables

Create a `.env` file in the root directory with:

```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
VITE_API_BASE_URL=http://localhost:3000/api
```

### Supabase Setup

To set up the required database tables in Supabase:

1. Create a `polls` table with columns:
   - id (UUID) - Primary key
   - question (text)
   - category (text)
   - city (text)
   - options (jsonb)
   - vote_count (integer)
   - image_url (text) - Added for image support
   - created_at (timestamp)
   - expires_at (timestamp)

2. Create a `votes` table with columns:
   - id (UUID) - Primary key
   - poll_id (uuid)
   - option_id (uuid)
   - user_id (uuid)
   - created_at (timestamp)

3. Enable Row Level Security (RLS) on both tables
4. Set up appropriate policies for read and write access

## Project Structure

```
src/
├── components/     # Reusable UI components
├── lib/            # Library files (Supabase client, etc.)
├── pages/          # Page components
├── styles/         # Global styles
└── App.jsx         # Main application component
```

## Supabase Integration

This project integrates with Supabase for all database operations:

- **Polls**: Stored in the `polls` table
- **Images**: Uploaded to Supabase Storage and URLs stored in the database
- **Error Handling**: Comprehensive error handling for all Supabase operations

For more information about Supabase integration, see [SUPABASE_INTEGRATION.md](SUPABASE_INTEGRATION.md).

## License

MIT