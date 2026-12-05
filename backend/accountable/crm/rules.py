"""Business rules for the sales pipeline (spec R5, R6)."""

from decimal import ROUND_HALF_UP, Decimal

STAGES = ("Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost")
OPEN_STAGES = STAGES[:4]
PROBABILITY = {"Lead": 5, "Qualified": 20, "Proposal": 40, "Negotiation": 70, "Won": 100, "Lost": 0}
ACTIVITY_TYPES = ("Call", "Email", "Meeting", "Note", "Task")


def expected_revenue(value: int, stage: str) -> int:
    """Value weighted by stage probability, in whole dollars, halves rounding up."""
    weighted = Decimal(value) * PROBABILITY[stage] / 100
    return int(weighted.quantize(Decimal(1), rounding=ROUND_HALF_UP))
