# PRD: Family Expense Tracker
Source: docs/product/vision.md
Capability prefixes: AUTH (Accounts and sign-in), FAM (Family and invites), EXP (Expenses), CAT (Categories), BUD (Monthly family budget), ALR (Budget alerts), RPT (Totals and reports)

## Roles
- **Visitor:** someone who does not have an account yet, or is not signed in.
- **Family member:** a signed-in user who belongs to a family. Records their own expenses and can see the combined family view.

## Accounts and sign-in   (prefix AUTH)
- AUTH-001 As a visitor, I want to create my own account on the web so that I can record my expenses.
  - WHEN a visitor submits the sign-up form with a name, an email in a valid format that no other account uses, and a password of at least 8 characters THE SYSTEM SHALL create an account for that person.
  - WHEN a visitor submits the sign-up form with a missing name, an email that is not in a valid format, or a password shorter than 8 characters THE SYSTEM SHALL refuse the sign-up and say which field is wrong.
  - WHEN a visitor submits the sign-up form with an email that another account already uses THE SYSTEM SHALL refuse the sign-up and say why.
  - Priority: Must
- AUTH-002 As a family member, I want to sign in with my own login so that only I can record expenses as me.
  - WHEN a user submits a correct email and password THE SYSTEM SHALL sign them in.
  - WHEN a user submits a wrong email or password THE SYSTEM SHALL refuse the sign-in, following NFR-S5.
  - Priority: Must
- AUTH-003 As a family member, I want to sign out so that others using the same device cannot act as me. [ASSUMPTION]
  - WHEN a signed-in user signs out THE SYSTEM SHALL end their session.
  - Priority: Should
- AUTH-004 As a family member, I want to delete my account so that my data is not kept after I stop using the app.
  - WHEN a family member deletes their account THE SYSTEM SHALL delete the account and remove all of that member's expenses from the family.
  - WHEN the last member of a family deletes their account THE SYSTEM SHALL also delete the family, its budget, its categories and its invite links.
  - Priority: Must

## Family and invites   (prefix FAM)
- FAM-001 As a visitor, I want a family to be created for me when I sign up without an invite so that my family has one shared space and budget.
  - WHEN a visitor creates an account without an invite link THE SYSTEM SHALL create a new family and make that person its first member.
  - Priority: Must
- FAM-002 As a family member, I want to get an invite link so that I can bring other family members in.
  - WHEN any family member asks for an invite link THE SYSTEM SHALL give a link that lets the person who opens it join that family.
  - WHEN an invite link is less than 7 days old THE SYSTEM SHALL accept it, as many times as it is used.
  - WHEN an invite link is 7 days old or older THE SYSTEM SHALL treat it as not valid.
  - Priority: Must
- FAM-003 As a visitor with an invite link, I want to create my account and join my family so that my expenses count toward the family total.
  - WHEN a visitor opens a valid invite link and creates an account THE SYSTEM SHALL add them to the family named in the link, and not create a new family.
  - WHEN a person opens an invite link that is not valid THE SYSTEM SHALL not add them to any family and say the link is not valid.
  - WHEN a user who already belongs to a family opens another family's invite link THE SYSTEM SHALL not move them and say they are already in a family.
  - Priority: Must
- FAM-004 As a family member, I want a combined family view of all members' expenses so that we see where the family's money goes.
  - WHEN a family member opens the family view THE SYSTEM SHALL show the expenses of every member of their family.
  - WHEN a family member opens the family view THE SYSTEM SHALL show, for each expense, the member who recorded it.
  - WHEN a family member opens the family view THE SYSTEM SHALL not show any expense from another family.
  - Priority: Must

## Expenses   (prefix EXP)
- EXP-001 As a family member, I want to record an expense with amount, date, category, note and payment method so that all my spending is tracked.
  - WHEN a family member saves an expense with a valid amount, date, category and payment method THE SYSTEM SHALL store it as that member's expense in INR. The note is optional.
  - WHEN a family member tries to save an expense without an amount, date, category or payment method THE SYSTEM SHALL not save it and show which field is missing.
  - WHEN a family member enters an amount that is ₹0 or less, has more than 2 decimal places, or is more than ₹10,00,000 THE SYSTEM SHALL not save it and say why.
  - WHEN a family member enters a date after today (IST) THE SYSTEM SHALL not save it and say why.
  - Priority: Must
- EXP-002 As a family member, I want to choose UPI or Cash as the payment method so that I know how I paid.
  - WHEN a family member records an expense THE SYSTEM SHALL offer only UPI and Cash as payment methods.
  - Priority: Must
- EXP-003 As a family member, I want to filter the family view by date range, category, payment method and family member so that I can find what I need.
  - WHEN a family member applies one or more filters THE SYSTEM SHALL show only the family-view expenses that match all applied filters.
  - WHEN a family member clears the filters THE SYSTEM SHALL show all family-view expenses again.
  - WHEN a family member enters a date range whose start is after its end THE SYSTEM SHALL show an error and not apply the filter.
  - Priority: Must
- EXP-004 As a family member, I want to filter the family view by amount so that I can find large or small expenses.
  - WHEN a family member enters a minimum amount, a maximum amount, or both THE SYSTEM SHALL show only the family-view expenses within those limits, together with any other applied filters. An empty limit means no limit on that side.
  - WHEN a family member enters a minimum that is more than the maximum THE SYSTEM SHALL show an error and not apply the filter.
  - Priority: Should
- EXP-005 As a family member, I want to edit an expense I recorded so that I can fix mistakes.
  - WHEN a family member saves changes to their own expense THE SYSTEM SHALL save them, using the same field rules as EXP-001.
  - WHEN a family member tries to edit an expense another member recorded THE SYSTEM SHALL not allow it.
  - Priority: Should
- EXP-006 As a family member, I want to delete an expense I recorded so that wrong entries do not count.
  - WHEN a family member deletes their own expense THE SYSTEM SHALL remove it.
  - WHEN a family member tries to delete an expense another member recorded THE SYSTEM SHALL not allow it.
  - Priority: Should

## Categories   (prefix CAT)
- CAT-001 As a family member, I want a ready list of common categories so that I can start recording right away.
  - WHEN a family member records an expense THE SYSTEM SHALL offer the 10 default categories: Food, Groceries, Rent, Utilities, Transport, Shopping, Health, Education, Entertainment, Other.
  - Priority: Must
- CAT-002 As a family member, I want to add my own category so that I can group spending the way I need.
  - WHEN a family member adds a category with a name THE SYSTEM SHALL save it and offer it when that member records an expense.
  - WHEN a family member records an expense THE SYSTEM SHALL not offer categories that other members added.
  - WHEN an expense uses a category a member added THE SYSTEM SHALL show that category name to every family member in the family view and reports.
  - WHEN a family member adds or renames a category to a name that matches a default category or one of their own categories, ignoring upper/lower case, THE SYSTEM SHALL not save it and say why.
  - Priority: Must
- CAT-003 As a family member, I want to rename a category I added so that I can fix it.
  - WHEN a family member renames a category they added THE SYSTEM SHALL save the change.
  - WHEN a family member tries to edit a default category or a category another member added THE SYSTEM SHALL not allow it. [ASSUMPTION]
  - Priority: Must

## Monthly family budget   (prefix BUD)
- BUD-001 As a family member, I want my family to have one monthly budget so that we know how much we planned to spend.
  - WHEN a family is created THE SYSTEM SHALL set its monthly budget to ₹1,00,000.
  - Priority: Must
- BUD-002 As a family member, I want to change the monthly family budget so that it matches our plans.
  - WHEN any family member saves a new budget that is a whole number of rupees above ₹0 THE SYSTEM SHALL use it as the family's budget for the current month and all later months.
  - WHEN a family member saves a budget that is not a whole number of rupees above ₹0 THE SYSTEM SHALL not save it and say why.
  - Priority: Must
- BUD-003 As a family member, I want the family view to show the shared family budget so that we know how much is left.
  - WHEN a family member opens the family view THE SYSTEM SHALL show the monthly budget, the family's total spent this month, and the amount left (budget minus total spent).
  - Priority: Must

## Budget alerts   (prefix ALR)
- ALR-001 As a family member, I want an in-app alert when family spending reaches 80% of the budget so that we can slow down in time.
  - WHEN the family's total spent this month reaches 80% of the monthly budget (₹80,000 by default) and is not over the budget THE SYSTEM SHALL show an in-app alert to each family member.
  - WHEN a member has already seen the 80% alert this month THE SYSTEM SHALL not show it to that member again this month.
  - Priority: Must
- ALR-002 As a family member, I want an in-app alert when family spending goes over the budget so that we know we have overspent.
  - WHEN the family's total spent this month goes over the monthly budget THE SYSTEM SHALL show an in-app alert to each family member.
  - WHEN a member has already seen the over-budget alert this month THE SYSTEM SHALL not show it to that member again this month.
  - WHEN a member gets the over-budget alert without having seen the 80% alert this month THE SYSTEM SHALL show only the over-budget alert and count the 80% alert as shown to that member.
  - Priority: Must
- ALR-003 As a family member, I want alerts to follow the current budget so that a budget change is reflected.
  - WHEN the monthly budget is changed THE SYSTEM SHALL check the family's total spent this month against the new budget, following ALR-001 and ALR-002.
  - WHEN an alert has already been shown to a member this month THE SYSTEM SHALL not show it to them again this month, even after a budget change.
  - Priority: Must

## Totals and reports   (prefix RPT)
- RPT-001 As a family member, I want to see total spent this month, updated every time an expense is added, so that I always know where we stand.
  - WHEN a family member views their screen THE SYSTEM SHALL show both their own total spent this month and the family's total spent this month.
  - WHEN an expense is saved THE SYSTEM SHALL update both totals for the member who saved it within the NFR-P1 target (under 1 s), without a manual refresh.
  - WHEN another member loads a page after an expense is saved THE SYSTEM SHALL show the updated totals. Live updates on other members' open screens are not required.
  - Priority: Must
- RPT-002 As a family member, I want a category-wise expense report with pie and bar charts so that I can see where the money goes.
  - WHEN a family member opens the category report THE SYSTEM SHALL show the whole family's total spent per category for the current month, as a pie chart and as a bar chart.
  - WHEN a family member changes the report's date range THE SYSTEM SHALL show the totals for that range.
  - WHEN a family member applies EXP-003 or EXP-004 filters to the report THE SYSTEM SHALL include only matching expenses.
  - WHEN there are no expenses in the report period THE SYSTEM SHALL show "No expenses for this period" in place of the charts.
  - Priority: Must

## Business rules     BR-001 ...
- BR-001 Currency is INR only.
- BR-002 Payment methods are UPI and Cash only.
- BR-003 The 10 default categories are: Food, Groceries, Rent, Utilities, Transport, Shopping, Health, Education, Entertainment, Other.
- BR-004 A member can add categories and can rename only the categories they added. No one can edit a default category. [ASSUMPTION] Only the creator can use their category for new expenses; everyone in the family sees its name on existing expenses.
- BR-005 Each family has one monthly budget. There are no per-category budgets.
- BR-006 The default monthly budget is ₹1,00,000.
- BR-007 Any family member can edit the family budget. The budget is a whole number of rupees above ₹0. A change applies to the current month and all later months.
- BR-008 Alerts fire at 80% of the monthly budget and when spending goes over the budget. Alerts are in-app only.
- BR-009 Each alert shows once per month to each member (see Assumptions).
- BR-010 Every member of a family can see all expenses of that family. No one can see another family's expenses. [ASSUMPTION] See NFR-PR1.
- BR-011 An expense needs an amount, date, category and payment method. The note is optional.
- BR-012 An invite link is valid for 7 days and can be used more than once in that time.
- BR-013 An expense amount is more than ₹0, at most ₹10,00,000, with up to 2 decimal places. Its date cannot be after today.
- BR-014 A user belongs to exactly one family. Signing up without an invite link creates a new family.
- BR-015 A member can edit and delete only the expenses they recorded.
- BR-016 Category names must be unique per member, ignoring upper/lower case, and cannot match a default category.
- BR-017 "This month" and "today" use Indian Standard Time (IST) for all users.
- BR-018 When the last member of a family deletes their account, the family and all its data are deleted.

## Not in scope
- Export of reports (CSV / PDF)
- Income tracking
- Recurring expenses
- Receipt photos
- Bank import
- Multiple currencies
- Mobile app
- Email or other non-app notifications
- Per-category budgets
- Password reset ("forgot password")
- Deleting categories
- Live updates on other members' open screens

## Assumptions / Open questions
- [ASSUMPTION] "Shows once" means once per month, since the budget is monthly (from the vision).
- [ASSUMPTION] "This month" means the current calendar month in IST.
- [ASSUMPTION] "Reaches 80%" means total spent is greater than or equal to 80% of the budget; "goes over" means total spent is strictly greater than the budget.
- [ASSUMPTION] Budget alerts and the monthly budget use the family's combined spending, not one member's.
- The vision goal "Record 100% of family expenses" is a product outcome. It depends on members' habits, not on software behaviour, so it has no requirement or test.
