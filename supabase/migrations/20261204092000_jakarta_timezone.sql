-- "Today" in the loan rules (start date, overdue) follows office time in Jakarta, not UTC.
alter database postgres set timezone to 'Asia/Jakarta';
