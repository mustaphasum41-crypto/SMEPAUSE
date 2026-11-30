/** Central configuration for the break manager. */

export type BreakType = "short" | "lunch";
export type BreakStatus = "active" | "completed";
export type Floor = 3 | 4;

export const ADMIN_USERNAME = "Admin";
export const ADMIN_PASSWORD = "Admin12346";

/** Operational day starts here; history is wiped at this hour every day. */
export const RESET_HOUR = 7;

export const FLOOR_CAPACITY = 4;
export const FLOORS: Floor[] = [3, 4];

export const BREAK_TYPES: Record<
  BreakType,
  { label: string; shortLabel: string; minutes: number; blurb: string }
> = {
  short: {
    label: "Short Break",
    shortLabel: "Short",
    minutes: 20,
    blurb: "Max 20 minutes",
  },
  lunch: {
    label: "Lunch Break",
    shortLabel: "Lunch",
    minutes: 70,
    blurb: "Max 1 hour 10 minutes",
  },
};

export const SEED_SMES = [
  "Aisha Rahman",
  "Daniel Okafor",
  "Priya Nair",
  "Marcus Chen",
  "Sofia Alvarez",
  "Tomasz Nowak",
];

export interface SmeDto {
  id: number;
  name: string;
}

export interface BreakDto {
  id: number;
  smeId: number;
  smeName: string;
  requestedById: number | null;
  requestedByName: string | null;
  breakType: BreakType;
  floor: number;
  startedAt: number;
  endsAt: number;
  endedAt: number | null;
  plannedMinutes: number;
  durationMinutes: number | null;
  status: BreakStatus;
  endedByName: string | null;
  forced: boolean;
}

export interface StateDto {
  dayKey: string;
  serverTime: number;
  smes: SmeDto[];
  breaks: BreakDto[];
  admin: boolean;
}

export function isBreakType(value: unknown): value is BreakType {
  return value === "short" || value === "lunch";
}

export function isFloor(value: unknown): value is Floor {
  return value === 3 || value === 4;
}
