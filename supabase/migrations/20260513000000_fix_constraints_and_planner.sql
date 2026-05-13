-- Fix mood constraint: allow all 10 mood values
ALTER TABLE public.daily_logs DROP CONSTRAINT IF EXISTS daily_logs_mood_check;
ALTER TABLE public.daily_logs ADD CONSTRAINT daily_logs_mood_check
  CHECK (mood IN ('ecstatic','happy','calm','loved','neutral','tired','sad','stressed','angry','sick'));

-- Fix expenses: drop category restriction so any custom value is allowed
ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_category_check;

-- Extend planner_events with category and priority
ALTER TABLE public.planner_events ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'personal';
ALTER TABLE public.planner_events ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium';
