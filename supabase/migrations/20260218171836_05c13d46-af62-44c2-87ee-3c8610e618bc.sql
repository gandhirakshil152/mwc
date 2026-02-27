
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'client');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  whatsapp_number TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role app_role NOT NULL DEFAULT 'client',
  UNIQUE (user_id, role)
);

-- Create user_applications table
CREATE TABLE public.user_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pan_number TEXT,
  aadhaar_number TEXT,
  pan_card_path TEXT,
  aadhaar_card_path TEXT,
  payment_screenshot_path TEXT,
  application_status TEXT NOT NULL DEFAULT 'pending',
  admin_comments TEXT,
  amount_paid NUMERIC,
  plan_selected TEXT,
  whatsapp_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create offers table
CREATE TABLE public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  duration TEXT,
  features TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create terms_conditions table
CREATE TABLE public.terms_conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Helper function: check if user is admin by auth.uid()
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE p.auth_id = auth.uid() AND ur.role = 'admin'
  )
$$;

-- Helper function: get profile id from auth uid
CREATE OR REPLACE FUNCTION public.get_my_profile_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE auth_id = auth.uid() LIMIT 1
$$;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terms_conditions ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth_id = auth.uid());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Admin can delete profiles" ON public.profiles
  FOR DELETE USING (public.is_admin_user());

-- User roles RLS
CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT USING (
    user_id = public.get_my_profile_id() OR public.is_admin_user()
  );

CREATE POLICY "Admin can manage roles" ON public.user_roles
  FOR ALL USING (public.is_admin_user());

CREATE POLICY "System can insert roles" ON public.user_roles
  FOR INSERT WITH CHECK (true);

-- User applications RLS
CREATE POLICY "Users can view own application" ON public.user_applications
  FOR SELECT USING (
    profile_id = public.get_my_profile_id() OR public.is_admin_user()
  );

CREATE POLICY "Users can insert own application" ON public.user_applications
  FOR INSERT WITH CHECK (profile_id = public.get_my_profile_id());

CREATE POLICY "Users can update own pending application" ON public.user_applications
  FOR UPDATE USING (
    (profile_id = public.get_my_profile_id() AND application_status = 'pending')
    OR public.is_admin_user()
  );

-- Offers RLS
CREATE POLICY "Anyone can view active offers" ON public.offers
  FOR SELECT USING (is_active = true OR public.is_admin_user());

CREATE POLICY "Admin can manage offers" ON public.offers
  FOR ALL USING (public.is_admin_user());

CREATE POLICY "Admin can insert offers" ON public.offers
  FOR INSERT WITH CHECK (public.is_admin_user());

-- Terms RLS
CREATE POLICY "Anyone can view active terms" ON public.terms_conditions
  FOR SELECT USING (is_active = true OR public.is_admin_user());

CREATE POLICY "Admin can manage terms" ON public.terms_conditions
  FOR ALL USING (public.is_admin_user());

CREATE POLICY "Admin can insert terms" ON public.terms_conditions
  FOR INSERT WITH CHECK (public.is_admin_user());

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
  BEFORE UPDATE ON public.user_applications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('kyc-documents', 'kyc-documents', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-screenshots', 'payment-screenshots', false);

-- Storage RLS for kyc-documents
CREATE POLICY "Users can upload own kyc" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'kyc-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users and admin can view kyc" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'kyc-documents' AND
    (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin_user())
  );

-- Storage RLS for payment-screenshots
CREATE POLICY "Users can upload payment screenshot" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'payment-screenshots' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users and admin can view payment" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'payment-screenshots' AND
    (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin_user())
  );

-- Seed initial T&C
INSERT INTO public.terms_conditions (content, version, is_active) VALUES (
  'DISCLAIMER: Modhvanik Wealth Creation Group is NOT registered with SEBI (Securities and Exchange Board of India). We are not a SEBI-registered investment advisor. The information provided in this group is for educational purposes only and should not be construed as investment advice. Investing in securities involves risk, including the possible loss of principal. Past performance is not indicative of future results. Please consult a qualified financial advisor before making any investment decisions. By joining this group, you acknowledge that you have read and understood this disclaimer.',
  '1.0',
  true
);

-- Seed initial offers
INSERT INTO public.offers (title, description, price, duration, features, is_active, is_featured) VALUES
  ('Basic Plan', 'Entry level access to our wealth creation tips', 999, '1 Month', ARRAY['Daily Market Tips', 'WhatsApp Group Access', 'Weekly Analysis'], true, false),
  ('Premium Plan', 'Full access to all premium content and analysis', 2999, '3 Months', ARRAY['Daily Market Tips', 'WhatsApp Group Access', 'Weekly Analysis', 'Live Sessions', 'Portfolio Review', 'Priority Support'], true, true),
  ('Elite Plan', 'Exclusive elite membership with personal guidance', 7999, '6 Months', ARRAY['Daily Market Tips', 'WhatsApp Group Access', 'Weekly Analysis', 'Live Sessions', 'Portfolio Review', 'Priority Support', '1-on-1 Consultation', 'Exclusive Calls'], true, false);
