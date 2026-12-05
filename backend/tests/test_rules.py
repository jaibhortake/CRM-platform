import pytest

from accountable.crm.rules import PROBABILITY, expected_revenue


def test_agreed_pessimistic_probabilities():
    assert PROBABILITY == {
        "Lead": 5,
        "Qualified": 20,
        "Proposal": 40,
        "Negotiation": 70,
        "Won": 100,
        "Lost": 0,
    }


@pytest.mark.parametrize(
    ("value", "stage", "expected"),
    [
        (1000, "Lead", 50),
        (10, "Lead", 1),
        (30, "Lead", 2),
        (1, "Proposal", 0),
        (0, "Won", 0),
        (999, "Lost", 0),
    ],
)
def test_expected_revenue_rounds_half_up(value, stage, expected):
    assert expected_revenue(value, stage) == expected
