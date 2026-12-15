# Vision: Expense Tracker
## Problem          who has it and what it costs them today
Individuals and families who don't use any tool to track spending. Today they cannot see their expenses month by month or by category, so they don't know where their money goes or how close they are to their monthly budget. (People like the product owner face the same problem.)

## Users            main user types
- **Family member:** each member has their own login and records their own expenses.
- **Family (combined view):** a combined view of all members' expenses and the shared family budget.

## Goals            measurable, e.g. "track 100% of monthly spending"
- Record 100% of family expenses in the app.
- After each expense is added, users can immediately see total spent this month.
- Users get an alert at 80% of the monthly family budget, and again once it is exceeded.

## MVP              what the first release must do
- Web app. Each family member creates their own account on the web and joins their family through an invite link.
- Record an expense: amount, date, category, note, payment method. Currency is INR only.
- Categories: a default list of 10 (Food, Groceries, Rent, Utilities, Transport, Shopping, Health, Education, Entertainment, Other), plus any member can add and edit their own.
- Payment methods: UPI and Cash.
- A running total that updates on every new expense: total spent this month.
- Filters: date range, category, payment method, family member, amount.
- One monthly family budget (no per-category budgets), default ₹1,00,000. Any member can edit it.
- In-app alerts at 80% of the budget (₹80,000 by default) and when spending goes over the budget. Each alert shows once.
- Combined family view of all members' expenses, visible to every member.
- Reports: category-wise expense report, with pie and bar charts.

## Not in MVP
- Export of reports (CSV / PDF)
- Income tracking
- Recurring expenses
- Receipt photos
- Bank import
- Multiple currencies
- Mobile app
- Email or other non-app notifications
- Per-category budgets

## Assumptions / Open questions
- [ASSUMPTION] "Shows once" means once per month, since the budget is monthly.
