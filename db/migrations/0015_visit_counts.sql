-- 0015: how many times the public site was opened, per day (docs/adr/0014). One number per day and kind:
-- no IP, no cookie, no id, nothing about who. 'views' is any page; 'arrivals' is a page not reached from another
-- page of this site. Signed-in admins are not counted.

CREATE TABLE visit_counts (
  day  date    NOT NULL,
  kind text    NOT NULL CHECK (kind IN ('views', 'arrivals')),
  n    integer NOT NULL DEFAULT 0 CHECK (n >= 0),
  PRIMARY KEY (day, kind)
);
ALTER TABLE visit_counts ENABLE ROW LEVEL SECURITY;
