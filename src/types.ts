export interface DenominationItem {
  value: number;
  label: string;
  qty: number | '';
}

export interface ScheduleItem {
  id: number;
  label: string;
  amount: number | '';
}

export interface SavedAudit {
  id: string;
  timestamp: string;
  title: string;
  denominations: Record<number, number>;
  schedules: { id: number; label: string; amount: number }[];
  totalCash: number;
  totalSchedules: number;
  difference: number;
  notes?: string;
}
