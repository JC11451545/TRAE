-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create user profile table (extends Supabase auth.users)
-- Note: We generally don't create a separate 'users' table if using Supabase Auth, 
-- but we'll create a 'profiles' table to store additional info like height/weight.
-- The technical architecture called for a 'users' table, we will map this to 'profiles' linked to auth.users.

CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255),
    nickname VARCHAR(100),
    birth_date DATE,
    height_cm INTEGER,
    weight_kg DECIMAL(5,2),
    gender VARCHAR(10),
    language VARCHAR(10) DEFAULT 'zh-CN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Food Database Table
CREATE TABLE food_database (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100),
    calories_per_100g DECIMAL(6,2) NOT NULL,
    protein_per_100g DECIMAL(5,2) DEFAULT 0,
    fat_per_100g DECIMAL(5,2) DEFAULT 0,
    carbs_per_100g DECIMAL(5,2) DEFAULT 0,
    fiber_per_100g DECIMAL(5,2) DEFAULT 0,
    other_nutrients JSONB,
    is_custom BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Food Records Table
CREATE TABLE food_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    food_id UUID REFERENCES food_database(id),
    food_name VARCHAR(200) NOT NULL,
    weight_grams DECIMAL(6,2) NOT NULL,
    total_calories DECIMAL(7,2) NOT NULL,
    image_path TEXT,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    nutrition_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_food_database_name ON food_database(name);
CREATE INDEX idx_food_database_category ON food_database(category);
CREATE INDEX idx_food_records_user_id ON food_records(user_id);
CREATE INDEX idx_food_records_recorded_at ON food_records(recorded_at DESC);

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_database ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_records ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Food Database Policies
-- Anon and Authenticated can read public food database
CREATE POLICY "Public read access to food database" ON food_database
    FOR SELECT TO anon, authenticated USING (true);
-- Only authenticated users can create custom foods (if implemented)
CREATE POLICY "Authenticated users can create custom foods" ON food_database
    FOR INSERT TO authenticated WITH CHECK (true);

-- Food Records Policies
CREATE POLICY "Users can view own food records" ON food_records
    FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own food records" ON food_records
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own food records" ON food_records
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own food records" ON food_records
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Grant Permissions
GRANT SELECT ON food_database TO anon, authenticated;
GRANT ALL ON food_records TO authenticated;
GRANT ALL ON profiles TO authenticated;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nickname)
  VALUES (new.id, new.email, split_part(new.email, '@', 1));
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
