export const STAGES = ["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as const;

export const STAGE_COLOR: Record<string, string> = {
  Lead: "#64748B",
  Qualified: "#0284C7",
  Proposal: "#0F766E",
  Negotiation: "#D97706",
  Won: "#15803D",
  Lost: "#B91C1C",
};

export const ACTIVITY_TYPES = ["Call", "Email", "Meeting", "Note", "Task"] as const;
