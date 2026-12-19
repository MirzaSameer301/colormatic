import { supabase } from '@/lib/supabase';

const PKT_TIME_ZONE = 'Asia/Karachi';

export function getAnalyticsDateRange(mode, customStart = '', customEnd = '', now = new Date()) {
  const formatParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PKT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const getPart = (type) => formatParts.find((part) => part.type === type)?.value;
  const year = Number(getPart('year'));
  const month = Number(getPart('month'));

  if (mode === 'yearly') {
    return {
      start: `${year}-01-01T00:00:00+05:00`,
      end: `${year + 1}-01-01T00:00:00+05:00`,
      label: `Jan 1–Dec 31, ${year}`,
    };
  }

  if (mode === 'custom') {
    if (!customStart || !customEnd) throw new Error('Select both a start and end date.');
    if (customStart > customEnd) throw new Error('Start date must be before or equal to end date.');
    const startDate = new Date(`${customStart}T00:00:00+05:00`);
    const endDate = new Date(`${customEnd}T00:00:00+05:00`);
    endDate.setDate(endDate.getDate() + 1);
    return {
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      label: `${customStart} to ${customEnd}`,
    };
  }

  const startDate = new Date(`${year}-${String(month).padStart(2, '0')}-01T00:00:00+05:00`);
  const nextMonth = month === 12
    ? new Date(`${year + 1}-01-01T00:00:00+05:00`)
    : new Date(`${year}-${String(month + 1).padStart(2, '0')}-01T00:00:00+05:00`);
  return {
    start: startDate.toISOString(),
    end: nextMonth.toISOString(),
    label: new Intl.DateTimeFormat('en-PK', { timeZone: PKT_TIME_ZONE, month: 'long', year: 'numeric' }).format(now),
  };
}

export async function getAdminDashboardAnalytics(range) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_admin_dashboard_analytics', {
    p_start: range.start,
    p_end: range.end,
  });
  if (error) throw error;
  if (!data) throw new Error('Analytics returned no data.');
  return data;
}
