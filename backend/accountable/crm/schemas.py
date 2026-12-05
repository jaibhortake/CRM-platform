from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator

Stage = Literal["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ActivityType = Literal["Call", "Email", "Meeting", "Note", "Task"]
ContactStatus = Literal["Lead", "Customer"]


class Text(BaseModel):
    @field_validator("*", mode="before")
    @classmethod
    def strip(cls, value):
        return value.strip() if isinstance(value, str) else value


def web_address(value: str | None) -> str | None:
    """Only http(s) websites, so a saved link can never run script (review round 1)."""
    if value and not value.lower().startswith(("http://", "https://")):
        raise ValueError("Website must start with http:// or https://")
    return value


class OrganizationIn(Text):
    name: str = Field(min_length=1, max_length=120)
    industry: str = ""
    website: str = ""
    phone: str = ""
    notes: str = ""

    _website = field_validator("website")(web_address)


class OrganizationPatch(Text):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    industry: str | None = None
    website: str | None = None
    phone: str | None = None
    notes: str | None = None

    _website = field_validator("website")(web_address)


class ContactIn(Text):
    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = ""
    phone: str = ""
    title: str = ""
    status: ContactStatus = "Lead"
    organization_id: int


class ContactPatch(Text):
    first_name: str | None = Field(default=None, min_length=1, max_length=80)
    last_name: str | None = Field(default=None, min_length=1, max_length=80)
    email: str | None = None
    phone: str | None = None
    title: str | None = None
    status: ContactStatus | None = None
    organization_id: int | None = None


class DealIn(Text):
    title: str = Field(min_length=1, max_length=120)
    value: int = Field(ge=0)
    stage: Stage = "Lead"
    close_date: date | None = None
    notes: str = ""
    organization_id: int
    contact_id: int | None = None


class DealPatch(Text):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    value: int | None = Field(default=None, ge=0)
    stage: Stage | None = None
    close_date: date | None = None
    notes: str | None = None
    organization_id: int | None = None
    contact_id: int | None = None


class ActivityIn(Text):
    type: ActivityType
    summary: str = Field(min_length=1, max_length=500)
    date: date
    done: bool = False
    contact_id: int | None = None
    deal_id: int | None = None


class ActivityPatch(BaseModel):
    done: bool
