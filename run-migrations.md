# Database Migration Guide

## Issue
The error "Could not find the 'budget' column of 'profiles' in the schema cache" indicates that the database migrations haven't been applied yet.

## Solution

### Option 1: Run Migrations via Supabase CLI

1. **Install Supabase CLI** (if not already installed):
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**:
   ```bash
   supabase login
   ```

3. **Link your project**:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```

4. **Run migrations**:
   ```bash
   supabase db push
   ```

### Option 2: Run Migrations via Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Run the following SQL commands manually:

```sql
-- Add helper and requester fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS helper_subjects TEXT[],
ADD COLUMN IF NOT EXISTS helper_bio TEXT,
ADD COLUMN IF NOT EXISTS requester_subjects TEXT[],
ADD COLUMN IF NOT EXISTS requester_description TEXT,
ADD COLUMN IF NOT EXISTS budget DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS urgency TEXT CHECK (urgency IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS experience TEXT,
ADD COLUMN IF NOT EXISTS is_helper BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_requester BOOLEAN DEFAULT false;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_is_helper ON public.profiles(is_helper);
CREATE INDEX IF NOT EXISTS idx_profiles_is_requester ON public.profiles(is_requester);
CREATE INDEX IF NOT EXISTS idx_profiles_helper_subjects ON public.profiles USING GIN(helper_subjects);
CREATE INDEX IF NOT EXISTS idx_profiles_requester_subjects ON public.profiles USING GIN(requester_subjects);
```

### Option 3: Reset and Re-run All Migrations

If you're still having issues, you can reset the database:

1. **Reset database** (⚠️ This will delete all data):
   ```bash
   supabase db reset
   ```

2. **Push all migrations**:
   ```bash
   supabase db push
   ```

## After Running Migrations

Once the migrations are applied successfully, you can uncomment the fields in `src/components/HelperRequesterSetup.tsx`:

1. Remove the `//` comments from all the helper and requester fields
2. The profile saving should work correctly

## Verification

To verify the migrations worked, you can check the table structure:

```sql
-- Check if the columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('budget', 'urgency', 'helper_subjects', 'requester_subjects', 'is_helper', 'is_requester');
```

This should return all the new columns if the migration was successful. 