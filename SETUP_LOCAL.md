# Running ONLYFWB Portal Locally with Supabase

This guide explains how to run the Base44-exported ONLYFWB Portal app locally using Supabase as the backend.

## Prerequisites

1. **Node.js** (v18 or higher)
2. **A Supabase account** (free tier works fine)
3. **Git** for version control

## Step 1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Choose your organization
5. Fill in project details:
   - **Name**: `onlyfwb-portal` (or any name you prefer)
   - **Database Password**: Create a strong password
   - **Region**: Choose closest to your location
6. Click "Create new project"

Wait for the project to be created (usually takes 2-3 minutes).

## Step 2: Get Supabase Credentials

1. In your Supabase dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (starts with `https://`)
   - **Anon public key** (starts with `eyJ`)

## Step 3: Set Up Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Copy the entire contents of `supabase-schema.sql` (in the project root)
4. Paste it into the SQL editor
5. Click "Run" to execute the schema

This will create all necessary tables and set up the database structure.

## Step 4: Configure Environment Variables

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit the `.env` file and add your Supabase credentials:
   ```env
   # Supabase Configuration (for local development)
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here

   # Base44 Configuration (original - leave empty to use local Supabase)
   VITE_BASE44_APP_ID=

   # Mode: "local" for Supabase, "production" for Base44
   VITE_APP_MODE=local
   ```

## Step 5: Install Dependencies and Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and go to `http://localhost:5173` (or the port shown in terminal)

## Step 6: Create Test Accounts

Since this is a fresh database, you'll need to create accounts. The login page has a "Create Account" button.

**Recommended test accounts:**

1. **Admin Account:**
   - Email: `admin@demo.com`
   - Password: `password123`

2. **Model Account:**
   - Email: `model@demo.com`
   - Password: `password123`

After creating accounts, you may need to manually update the `role` field in the `profiles` table:

1. Go to Supabase Dashboard → **Table Editor** → `profiles`
2. Find your admin user and change `role` from `model` to `admin`

## Step 7: Set Up Supabase Storage (Optional)

For file uploads to work:

1. Go to **Storage** in your Supabase dashboard
2. Click "New bucket"
3. Create a bucket named `uploads`
4. Set it to **Public** (for demo purposes)

## Features Available in Local Mode

✅ **Working Features:**
- User authentication (login/signup)
- All database operations (CRUD)
- User interface and navigation
- Basic role-based access control

🔧 **Mocked Features** (for development):
- Email sending (logged to console)
- File uploads (uses Supabase storage)
- LLM/AI integrations (returns mock responses)
- External API integrations (OnlyFans, Instagram, etc.)

## Switching Back to Base44 Production

To switch back to the original Base44 backend:

1. Edit `.env`:
   ```env
   VITE_APP_MODE=production
   VITE_BASE44_APP_ID=your-original-app-id
   ```

2. Restart the development server

## Troubleshooting

### "Supabase URL/Key not found" Error
- Double-check your `.env` file has the correct Supabase credentials
- Make sure you copied the URL and key exactly (no extra spaces)
- Restart the dev server after changing `.env`

### "Table doesn't exist" Errors
- Make sure you ran the entire `supabase-schema.sql` script
- Check the SQL Editor for any error messages
- Verify tables exist in **Table Editor**

### Authentication Issues
- Make sure you created the account through the app's signup form
- Check the `profiles` table exists and has your user data
- Verify RLS (Row Level Security) policies are set up correctly

### "Module not found" Errors
- Run `npm install` to ensure all dependencies are installed
- Clear your browser cache and restart the dev server

## Architecture Overview

The local setup replaces Base44's proprietary backend with:

- **Authentication**: Supabase Auth (instead of Base44 auth)
- **Database**: PostgreSQL via Supabase (instead of Base44 entities)
- **File Storage**: Supabase Storage (instead of Base44 integrations)
- **Real-time**: Supabase Real-time (optional, can be enabled)

The app automatically detects the `VITE_APP_MODE` and uses the appropriate client, making it easy to switch between local development and Base44 production.

## Need Help?

If you encounter issues:

1. Check the browser console for error messages
2. Check the Supabase dashboard logs
3. Ensure all environment variables are correctly set
4. Verify the database schema was applied successfully

The app is now fully functional for local development and testing!