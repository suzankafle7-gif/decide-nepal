# Supabase Integration

This project uses Supabase for database operations and storage. The following components are integrated with Supabase:

## Database Structure

The application expects a `polls` table in your Supabase database with the following structure:
- `id` (uuid) - Primary key
- `question` (text) - The poll question
- `category` (text) - Category of the poll
- `city` (text, nullable) - City associated with the poll
- `options` (jsonb) - Array of options with id and text
- `vote_count` (integer) - Total number of votes
- `image_url` (text, nullable) - URL to poll image
- `created_at` (timestamp) - When the poll was created
- `expires_at` (timestamp, nullable) - When the poll expires

## Key Features Implemented

1. **Poll Creation**: Users can create polls with questions, categories, options, and images
2. **Poll Display**: Polls are fetched from Supabase and displayed on the home page
3. **Poll Detail View**: Individual poll details are fetched by ID
4. **Image Upload**: Images are uploaded to Supabase Storage and URLs are stored in the database
5. **Error Handling**: Proper error handling for database operations

## Environment Variables

You need to set these environment variables in your `.env` file:
```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Usage

The application uses the Supabase client from `src/lib/supabaseClient.js` to communicate with your Supabase project. All database operations are performed through this client.

## Components Using Supabase

- `Home.jsx`: Fetches all polls for display on the main page
- `PollDetail.jsx`: Fetches individual poll by ID
- `CreatePoll.jsx`: Inserts new polls into the database
- `ImageUploader.jsx`: Uploads images to Supabase Storage and returns public URLs

## Testing

To test your Supabase setup, run:
```bash
node test-supabase-setup.js
```

This will verify that you can connect to your Supabase project and that the required environment variables are properly configured.