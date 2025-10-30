-- OnlyFWB Portal Database Schema for Supabase
-- This replaces the Base44 backend with local Supabase database

-- Enable RLS (Row Level Security)
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (handled by Supabase Auth, but we can extend it)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  role TEXT DEFAULT 'model', -- 'admin', 'model', 'staff'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agencies
CREATE TABLE public.agencies (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  accent_hex TEXT DEFAULT '#8b5cf6',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agency Memberships
CREATE TABLE public.agency_memberships (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  agency_id UUID REFERENCES public.agencies(id) ON DELETE CASCADE,
  role TEXT NOT NULL, -- 'owner', 'admin', 'staff', 'model'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, agency_id)
);

-- Models
CREATE TABLE public.models (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  onlyfans_username TEXT,
  instagram_username TEXT,
  twitter_username TEXT,
  tiktok_username TEXT,
  rate_per_hour DECIMAL(10,2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- External Connections (OnlyFans, Instagram, etc.)
CREATE TABLE public.external_connections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, -- 'onlyfans', 'instagram', 'twitter', 'tiktok'
  username TEXT,
  access_token TEXT,
  refresh_token TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notes
CREATE TABLE public.notes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT NOT NULL,
  visibility TEXT DEFAULT 'private', -- 'private', 'shared'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications
CREATE TABLE public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'admin_alert', 'admin_response', 'schedule_reminder'
  title TEXT NOT NULL,
  body TEXT,
  is_read BOOLEAN DEFAULT false,
  created_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Schedule Items
CREATE TABLE public.schedule_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  type TEXT, -- 'content', 'call', 'meeting'
  status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'cancelled'
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents
CREATE TABLE public.documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  category TEXT, -- 'contract', 'tax', 'legal', 'other'
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Resources
CREATE TABLE public.resources (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT,
  link_url TEXT,
  category TEXT,
  visibility TEXT DEFAULT 'all_models', -- 'all_models', 'specific_model'
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Viral Videos
CREATE TABLE public.viral_videos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  thumbnail_url TEXT,
  platform TEXT, -- 'tiktok', 'instagram', 'twitter'
  tags TEXT[],
  created_by UUID REFERENCES public.profiles(id),
  created_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly Metrics
CREATE TABLE public.metrics_weekly (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  revenue DECIMAL(10,2) DEFAULT 0,
  subscribers INTEGER DEFAULT 0,
  posts INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  messages INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(model_id, week_start)
);

-- Invoices
CREATE TABLE public.invoices (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  amount DECIMAL(10,2) NOT NULL,
  commission_rate DECIMAL(5,2) DEFAULT 20.00,
  commission_amount DECIMAL(10,2),
  net_amount DECIMAL(10,2),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_date DATE,
  status TEXT DEFAULT 'pending', -- 'pending', 'paid', 'overdue'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE public.audit_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  table_name TEXT,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers to tables that need them
CREATE TRIGGER handle_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_agencies_updated_at BEFORE UPDATE ON public.agencies FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_agency_memberships_updated_at BEFORE UPDATE ON public.agency_memberships FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_models_updated_at BEFORE UPDATE ON public.models FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_external_connections_updated_at BEFORE UPDATE ON public.external_connections FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_notes_updated_at BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_schedule_items_updated_at BEFORE UPDATE ON public.schedule_items FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_resources_updated_at BEFORE UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_metrics_weekly_updated_at BEFORE UPDATE ON public.metrics_weekly FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER handle_invoices_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viral_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metrics_weekly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (you can customize these based on your needs)
-- Profiles: Users can see and update their own profile
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Models: Users can see their own models, admins can see all
CREATE POLICY "Users can view own models" ON public.models FOR SELECT USING (auth.uid() = user_id OR EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner')
));

-- Additional model policies
CREATE POLICY "Users can insert own models" ON public.models
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own models" ON public.models
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all models" ON public.models
FOR ALL
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner')));

-- Resources policies
CREATE POLICY "Allow read access to resources" ON public.resources
FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Allow admins to manage resources" ON public.resources
FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
));

-- Viral Videos policies
CREATE POLICY "Allow read access to viral_videos" ON public.viral_videos
FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Allow admins to manage viral_videos" ON public.viral_videos
FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
));

-- Schedule items policies
CREATE POLICY "Users can view schedule items" ON public.schedule_items
FOR SELECT
USING (
  -- Models can see their own schedule items
  model_id IN (SELECT id FROM public.models WHERE user_id = auth.uid())
  OR
  -- Admins can see all schedule items
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Admins can create schedule items" ON public.schedule_items
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Admins can update schedule items" ON public.schedule_items
FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Admins can delete schedule items" ON public.schedule_items
FOR DELETE
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

-- Notifications policies
CREATE POLICY "Users can view their own notifications" ON public.notifications
FOR SELECT
USING (
  -- Models can see their own notifications
  model_id IN (SELECT id FROM public.models WHERE user_id = auth.uid())
  OR
  -- Admins can see all notifications
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Admins can create notifications" ON public.notifications
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Users can update their own notifications" ON public.notifications
FOR UPDATE
USING (
  -- Models can update their own notifications (mark as read)
  model_id IN (SELECT id FROM public.models WHERE user_id = auth.uid())
  OR
  -- Admins can update all notifications
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

CREATE POLICY "Admins can delete notifications" ON public.notifications
FOR DELETE
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'owner'))
);

-- Insert default agency
INSERT INTO public.agencies (name, accent_hex) VALUES ('ONLYFWB', '#8b5cf6');

-- Sample data insertion instructions:
-- 1. First, create user accounts through Supabase Auth (signup with admin@demo.com and model@demo.com)
-- 2. Find the actual user IDs in Authentication > Users in Supabase dashboard
-- 3. Replace the placeholder IDs below with the real user IDs
-- 4. Run this script to populate sample data

-- NOTE: Uncomment and update the sections below with real user IDs after creating accounts

-- Sample resources for models (can be inserted immediately)
INSERT INTO public.resources (title, description, link_url, category) VALUES
('Content Creation Best Practices', 'Complete guide on creating engaging content for OnlyFans platform', 'https://docs.onlyfwb.com/content-guide', 'guide'),
('Photography Lighting Setup', 'Professional lighting techniques for amateur photographers', 'https://docs.onlyfwb.com/lighting', 'tutorial'),
('Tax Guide for Content Creators', 'Essential tax information and deductions for independent creators', 'https://docs.onlyfwb.com/taxes', 'legal'),
('Social Media Marketing Strategies', 'How to grow your following across all platforms', 'https://docs.onlyfwb.com/marketing', 'marketing');

-- Sample viral videos (can be inserted immediately)
INSERT INTO public.viral_videos (title, description, video_url, thumbnail_url, platform, tags) VALUES
('Morning Routine That Changed Everything', 'My 5AM morning routine that boosted my productivity and confidence', 'https://www.tiktok.com/@example/video/123', 'https://example.com/thumbs/morning-routine.jpg', 'tiktok', ARRAY['morning', 'routine', 'productivity', 'selfcare']),
('Behind the Scenes: Content Day', 'What really goes into planning and shooting content for the week', 'https://www.instagram.com/p/example123/', 'https://example.com/thumbs/bts-content.jpg', 'instagram', ARRAY['bts', 'content', 'planning', 'creator']),
('Quick Confidence Boost Tips', '3 simple tricks to feel more confident on camera', 'https://www.tiktok.com/@example/video/456', 'https://example.com/thumbs/confidence.jpg', 'tiktok', ARRAY['confidence', 'tips', 'camera', 'creator']),
('Fashion Haul: Creator Essentials', 'Outfits that work perfect for content creation', 'https://www.instagram.com/p/example456/', 'https://example.com/thumbs/fashion-haul.jpg', 'instagram', ARRAY['fashion', 'haul', 'outfits', 'style']);

-- Sample data with real user IDs
-- admin@demo.com: 732b1a90-1b8b-4213-92f1-12abcfbfe9f5
-- model@demo.com: 0a4e7cf4-4157-4cf2-97cc-76642c3167d9

-- Confirm email addresses for demo users
UPDATE auth.users SET email_confirmed_at = NOW() WHERE email IN ('admin@demo.com', 'model@demo.com');

-- First, create profiles for the authenticated users
INSERT INTO public.profiles (id, email, role, is_active) VALUES
('732b1a90-1b8b-4213-92f1-12abcfbfe9f5', 'admin@demo.com', 'admin', true),
('0a4e7cf4-4157-4cf2-97cc-76642c3167d9', 'model@demo.com', 'model', true)
ON CONFLICT (id) DO UPDATE SET
  role = EXCLUDED.role,
  email = EXCLUDED.email;

-- Sample models with real user IDs
INSERT INTO public.models (user_id, display_name, bio, onlyfans_username, instagram_username, rate_per_hour, is_active) VALUES
('0a4e7cf4-4157-4cf2-97cc-76642c3167d9', 'Sophia Rose', 'Content creator specializing in lifestyle and fashion. Available for custom content and live sessions.', 'sophiarose_of', 'sophia.rose.model', 150.00, true),
('732b1a90-1b8b-4213-92f1-12abcfbfe9f5', 'Luna Star', 'Professional model with 5+ years experience. Expert in photo shoots and brand collaborations.', 'lunastar_vip', 'luna.star.official', 200.00, true),
('732b1a90-1b8b-4213-92f1-12abcfbfe9f5', 'Maya Belle', 'Rising star in content creation. Specializes in creative content and fan engagement.', 'mayabelle_exclusive', 'maya.belle.content', 120.00, true);

-- Sample weekly metrics for the models (using model names to identify them)
-- First, let's get the model IDs and insert metrics
WITH model_ids AS (
  SELECT id, display_name FROM public.models
)
INSERT INTO public.metrics_weekly (model_id, week_start, revenue, subscribers, posts, likes, comments, messages)
SELECT
  m.id,
  week_start,
  revenue,
  subscribers,
  posts,
  likes,
  comments,
  messages
FROM model_ids m
CROSS JOIN (
  VALUES
    -- Sophia Rose metrics (last 4 weeks)
    ('Sophia Rose', '2024-10-07'::date, 2450.00, 156, 12, 2340, 458, 89),
    ('Sophia Rose', '2024-10-14'::date, 2890.50, 168, 15, 2890, 512, 102),
    ('Sophia Rose', '2024-10-21'::date, 3120.75, 179, 13, 3150, 601, 95),
    ('Sophia Rose', '2024-10-28'::date, 2750.25, 182, 11, 2890, 543, 87),
    -- Luna Star metrics (last 4 weeks)
    ('Luna Star', '2024-10-07'::date, 4250.00, 234, 18, 4560, 789, 145),
    ('Luna Star', '2024-10-14'::date, 4890.75, 248, 20, 5120, 856, 162),
    ('Luna Star', '2024-10-21'::date, 5120.50, 261, 16, 4890, 734, 139),
    ('Luna Star', '2024-10-28'::date, 4675.25, 267, 14, 4320, 698, 128),
    -- Maya Belle metrics (last 4 weeks)
    ('Maya Belle', '2024-10-07'::date, 1890.00, 98, 14, 1560, 287, 67),
    ('Maya Belle', '2024-10-14'::date, 2340.25, 112, 17, 2890, 398, 82),
    ('Maya Belle', '2024-10-21'::date, 2750.75, 125, 19, 3450, 456, 94),
    ('Maya Belle', '2024-10-28'::date, 2980.50, 134, 16, 3120, 412, 89)
) AS metrics_data(model_name, week_start, revenue, subscribers, posts, likes, comments, messages)
WHERE m.display_name = metrics_data.model_name;

-- Sample schedule items for models
WITH model_ids AS (
  SELECT id, display_name FROM public.models
)
INSERT INTO public.schedule_items (model_id, title, description, scheduled_date, start_time, end_time, type, status, created_by)
SELECT
  m.id,
  title,
  description,
  scheduled_date,
  start_time,
  end_time,
  type,
  status,
  '732b1a90-1b8b-4213-92f1-12abcfbfe9f5' -- admin user as creator
FROM model_ids m
CROSS JOIN (
  VALUES
    -- Sophia Rose schedule
    ('Sophia Rose', 'Morning Yoga Content Shoot', 'Film yoga routine videos for wellness series', '2025-10-15'::date, '08:00'::time, '10:00'::time, 'content', 'pending'),
    ('Sophia Rose', 'Brand Collaboration Call', 'Discussion with fitness brand about partnership', '2025-10-20'::date, '14:00'::time, '15:00'::time, 'call', 'pending'),
    ('Sophia Rose', 'Fashion Photoshoot', 'Fall collection content for OnlyFans', '2025-10-25'::date, '10:00'::time, '14:00'::time, 'content', 'pending'),
    -- Luna Star schedule
    ('Luna Star', 'Live Stream Session', 'Interactive Q&A with subscribers', '2025-10-18'::date, '19:00'::time, '21:00'::time, 'content', 'pending'),
    ('Luna Star', 'Admin Check-in Meeting', 'Weekly performance review and planning', '2025-11-05'::date, '11:00'::time, '12:00'::time, 'meeting', 'pending'),
    ('Luna Star', 'Content Planning Session', 'Plan next weeks content calendar', '2025-11-12'::date, '13:00'::time, '15:00'::time, 'meeting', 'pending'),
    -- Maya Belle schedule
    ('Maya Belle', 'TikTok Content Creation', 'Batch create viral TikTok videos', '2025-10-22'::date, '16:00'::time, '18:00'::time, 'content', 'pending'),
    ('Maya Belle', 'Subscriber Call', 'Private video call with premium subscriber', '2025-11-08'::date, '20:00'::time, '21:00'::time, 'call', 'pending'),
    ('Maya Belle', 'Social Media Strategy Meeting', 'Plan cross-platform content strategy', '2025-11-15'::date, '10:00'::time, '11:30'::time, 'meeting', 'pending')
) AS schedule_data(model_name, title, description, scheduled_date, start_time, end_time, type, status)
WHERE m.display_name = schedule_data.model_name;