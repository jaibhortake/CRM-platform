-- Pipeline health (R15): when each deal entered each stage.
CREATE TABLE stage_history (
    id INTEGER PRIMARY KEY,
    deal_id INTEGER NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    entered_at TEXT NOT NULL
);
CREATE INDEX idx_stage_history_deal ON stage_history(deal_id);
-- Existing deals: one approximate row, dated when the deal was created.
INSERT INTO stage_history (deal_id, stage, entered_at)
SELECT id, stage, date(created_at) FROM deals;
