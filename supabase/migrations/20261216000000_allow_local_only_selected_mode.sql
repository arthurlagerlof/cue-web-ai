ALTER TABLE public.cue_request_statistics
  DROP CONSTRAINT IF EXISTS cue_request_statistics_selected_mode_check;

ALTER TABLE public.cue_request_statistics
  ADD CONSTRAINT cue_request_statistics_selected_mode_check
  CHECK (selected_mode IN ('web_ai', 'automatic', 'dots3_always', 'local_only'));
