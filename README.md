# ONLYFWB Portal

This app was originally created with Base44 and has been modified to run locally using Supabase as the backend.

## 🚀 Quick Start

### Option 1: Local Development (Recommended)

Run the app locally with Supabase backend:

```bash
npm install
npm run dev
```

**First time setup:** Follow the detailed instructions in [SETUP_LOCAL.md](./SETUP_LOCAL.md)

### Option 2: Base44 Production

To use the original Base44 backend, set up your environment:

```bash
# Set environment variables
VITE_APP_MODE=production
VITE_BASE44_APP_ID=your-base44-app-id
```

## 🏗️ Building the app

```bash
npm run build
```

## 📁 Project Structure

- `src/api/localClient.js` - Supabase client that mimics Base44 SDK
- `src/api/base44Client.js` - Unified client that switches between modes
- `supabase-schema.sql` - Database schema for local development
- `SETUP_LOCAL.md` - Detailed local setup instructions

## 🔧 Environment Variables

```env
# Mode: "local" or "production"
VITE_APP_MODE=local

# Supabase (for local development)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Base44 (for production)
VITE_BASE44_APP_ID=your-app-id
```

## 🔄 Switching Between Modes

The app automatically detects your environment configuration:

- **Local Mode**: Uses Supabase database and auth
- **Production Mode**: Uses Base44 services

## 🛠️ Features

### Working in Local Mode ✅
- User authentication and authorization
- All CRUD operations
- Real-time UI updates
- Role-based access control
- File storage (via Supabase)

### Mocked in Local Mode 🔧
- Email notifications (console logged)
- LLM/AI integrations (mock responses)
- External platform APIs (OnlyFans, Instagram, etc.)

## 📚 Documentation

- [Local Setup Guide](./SETUP_LOCAL.md) - Complete setup instructions
- [Database Schema](./supabase-schema.sql) - PostgreSQL schema

## 🆘 Support

For Base44-related questions: app@base44.com
For local development issues: Check the troubleshooting section in [SETUP_LOCAL.md](./SETUP_LOCAL.md)