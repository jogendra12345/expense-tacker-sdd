# PRD: Family Expense Tracker
Source: docs/product/vision.md
Capability prefixes: AUTH (Accounts and sign-in), FAM (Family and invites), EXP (Expenses), CAT (Categories), BUD (Monthly family budget), ALR (Budget alerts), RPT (Totals and reports)

## Roles
- **Visitor:** someone who does not have an account yet, or is not signed in.
- **Family member:** a signed-in user who belongs to a family. Records their own expenses and can see the combined family view.

## Accounts and sign-in   (prefix AUTH)
- AUTH-001 As a visitor, I want to create my own account on the web so that I can record my expenses.
  - WHEN a visitor submits the sign-up form with valid details THE SYSTEM SHALL create an account for that person.
  - WHEN a visitor submits the sign-up form with details that already belong to another account THE SYSTEM SHALL refuse the sign-up and say why. [ASSUMPTION]
  - [NEEDS CLARIFICATION] Which details are needed to sign up (for example email + password, phone, name)? What makes them "valid"?
  - Priority: Must
- AUTH-002 As a family member, I want to sign in with my own login so that only I can record expenses as me.
  - WHEN a user submits correct sign-in details THE SYSTEM SHALL sign them in.
  - WHEN a user submits wrong sign-in details THE SYSTEM SHALL refuse the sign-in, following NFR-S5.
  - Priority: Must
- AUTH-003 As a family member, I want to sign out so that others using the same device cannot act as me. [ASSUMPTION]
  - WHEN a signed-in user signs out THE SYSTEM SHALL end their session.
  - Priority: Should

## Family and invites   (prefix FAM)
- FAM-001 As a family member, I want to create a family so that my family has one shared space and budget.
  - WHEN a signed-in user who is not in a family creates a family THE SYSTEM SHALL create the family and make that user a member of it.
  - [NEEDS CLARIFICATION] The vision only says members join through an invite link. How is the family first created, and by whom?
  - Priority: Must
- FAM-002 As a family member, I want to get an invite link so that I can bring other family members in.
  - WHEN a family member asks for an invite link THE SYSTEM SHALL give a link that lets the person who opens it join that family.
  - WHEN an invite link is less than 7 days old THE SYSTEM SHALL accept it, as many times as it is used.
  - WHEN an invite link is 7 days old or older THE SYSTEM SHALL treat it as not valid.
  - [NEEDS CLARIFICATION] Can any member create an invite link, or only the person who created the family?
  - Priority: Must
- FAM-003 As a visitor with an invite link, I want to create my account and join my family so that my expenses count toward the family total.
  - WHEN a person opens a valid invite link and creates an account or signs in THE SYSTEM SHALL add them to the family named in the link.
  - WHEN a person opens an invite link that is not valid THE SYSTEM SHALL not add them to any family and say the link is not valid.
  - [NEEDS CLARIFICATION] Can a user belong to more than one family? What happens if a user already in a family opens another family's link?
  - Priority: Must
- FAM-004 As a family member, I want a combined family view of all members' expenses so that we see where the family's money goes.
  - WHEN a family member opens the family view THE SYSTEM SHALL show the expenses of every member of their family.
  - WHEN a family member opens the family view THE SYSTEM SHALL show, for each expense, the member who recorded it.
  - WHEN a family member opens the family view THE SYSTEM SHALL not show any expense from another family.
  - Priority: Must

## Expenses   (prefix EXP)
- EXP-001 As a family member, I want to record an expense with amount, date, category, note and payment method so that all my spending is tracked.
  - WHEN a family member saves an expense with an amount, date, category and payment method THE SYSTEM SHALL store it as that member's expense in INR. The note is optional.
  - WHEN a family member tries to save an expense without an amount, date, category or payment method THE SYSTEM SHALL not save it and show which field is missing.
  - [NEEDS CLARIFICATION] Amount rules: must it be more than ₹0? Are paise (decimals) allowed? Is there a maximum?
  - [NEEDS CLARIFICATION] Can the date be in the future?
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
  - WHEN a family member applies an amount filter THE SYSTEM SHALL show only the family-view expenses that match it, together with any other applied filters.
  - WHEN a family member enters amount filter values that are not valid THE SYSTEM SHALL show an error and not apply the filter.
  - [NEEDS CLARIFICATION] Does the amount filter mean a range (min and max)?
  - Priority: Should

## Categories   (prefix CAT)
- CAT-001 As a family member, I want a ready list of common categories so that I can start recording right away.
  - WHEN a family member records an expense THE SYSTEM SHALL offer the 10 default categories: Food, Groceries, Rent, Utilities, Transport, Shopping, Health, Education, Entertainment, Other.
  - Priority: Must
- CAT-002 As a family member, I want to add my own category so that I can group spending the way I need.
  - WHEN a family member adds a category with a name THE SYSTEM SHALL save it and offer it when that member records an expense.
  - [NEEDS CLARIFICATION] Is a member's own category visible to only that member, or to the whole family (for example in the family view and reports)?
  - [NEEDS CLARIFICATION] Are duplicate names allowed (for example a second "Food")?
  - Priority: Must
- CAT-003 As a family member, I want to edit a category I added so that I can fix or rename it.
  - WHEN a family member edits a category they added THE SYSTEM SHALL save the change.
  - WHEN a family member tries to edit a default category or a category another member added THE SYSTEM SHALL not allow it. [ASSUMPTION]
  - [NEEDS CLARIFICATION] Can a member delete their own category? If so, what happens to expenses already in it?
  - Priority: Must

## Monthly family budget   (prefix BUD)
- BUD-001 As a family member, I want my family to have one monthly budget so that we know how much we planned to spend.
  - WHEN a family is created THE SYSTEM SHALL set its monthly budget to ₹1,00,000.
  - Priority: Must
- BUD-002 As a family member, I want to change the monthly family budget so that it matches our plans.
  - WHEN any family member saves a new budget that is a whole number of rupees above ₹0 THE SYSTEM SHALL use it as the family's monthly budget.
  - WHEN a family member saves a budget that is not a whole number of rupees above ₹0 THE SYSTEM SHALL not save it and say why.
  - [NEEDS CLARIFICATION] Does a change apply to the current month only, or to this and all later months?
  - Priority: Must
- BUD-003 As a family member, I want the family view to show the shared family budget so that we know how much is left.
  - WHEN a family member opens the family view THE SYSTEM SHALL show the monthly budget, the family's total spent this month, and the amount left (budget minus total spent).
  - Priority: Must

## Budget alerts   (prefix ALR)
- ALR-001 As a family member, I want an in-app alert when family spending reaches 80% of the budget so that we can slow down in time.
  - WHEN the family's total spent this month reaches 80% of the monthly budget (₹80,000 by default) THE SYSTEM SHALL show an in-app alert.
  - WHEN the 80% alert has already been shown this month THE SYSTEM SHALL not show it again this month.
  - Priority: Must
- ALR-002 As a family member, I want an in-app alert when family spending goes over the budget so that we know we have overspent.
  - WHEN the family's total spent this month goes over the monthly budget THE SYSTEM SHALL show an in-app alert.
  - WHEN the over-budget alert has already been shown this month THE SYSTEM SHALL not show it again this month.
  - Priority: Must

## Totals and reports   (prefix RPT)
- RPT-001 As a family member, I want to see total spent this month, updated every time an expense is added, so that I always know where we stand.
  - WHEN an expense is saved THE SYSTEM SHALL update the total spent this month within the NFR-P1 target (under 1 s), without a manual refresh by the member who saved it.
  - [NEEDS CLARIFICATION] Is this the member's own total, the family total, or both?
  - [NEEDS CLARIFICATION] Should other members' screens update live, or on their next page load?
  - Priority: Must
- RPT-002 As a family member, I want a category-wise expense report with pie and bar charts so that I can see where the money goes.
  - WHEN a family member opens the category report THE SYSTEM SHALL show the total spent per category as a pie chart and as a bar chart.
  - WHEN there are no expenses in the report period THE SYSTEM SHALL show "No expenses for this period" in place of the charts.
  - [NEEDS CLARIFICATION] Which period does the report cover (current month, or a chosen date range)? Is it for the family or can it be for one member? Do the EXP-003 / EXP-004 filters apply to it?
  - Priority: Must

## Business rules     BR-001 ...
- BR-001 Currency is INR only.
- BR-002 Payment methods are UPI and Cash only.
- BR-003 The 10 default categories are: Food, Groceries, Rent, Utilities, Transport, Shopping, Health, Education, Entertainment, Other.
- BR-004 A member can add categories and can edit only the categories they added. No one can edit a default category. [ASSUMPTION]
- BR-005 Each family has one monthly budget. There are no per-category budgets.
- BR-006 The default monthly budget is ₹1,00,000.
- BR-007 Any family member can edit the family budget. The budget is a whole number of rupees above ₹0.
- BR-008 Alerts fire at 80% of the monthly budget and when spending goes over the budget. Alerts are in-app only.
- BR-009 Each alert shows once per month (see Assumptions).
- BR-010 Every member of a family can see all expenses of that family. No one can see another family's expenses. [ASSUMPTION] See NFR-PR1.
- BR-011 An expense needs an amount, date, category and payment method. The note is optional.
- BR-012 An invite link is valid for 7 days and can be used more than once in that time.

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

## Assumptions / Open questions
- [ASSUMPTION] "Shows once" means once per month, since the budget is monthly (from the vision).
- [ASSUMPTION] "This month" means the current calendar month. [NEEDS CLARIFICATION] In which time zone (for example IST for all users)?
- [ASSUMPTION] "Reaches 80%" means total spent is greater than or equal to 80% of the budget; "goes over" means total spent is strictly greater than the budget.
- [ASSUMPTION] Budget alerts and the monthly budget use the family's combined spending, not one member's.
- The vision goal "Record 100% of family expenses" is a product outcome. It depends on members' habits, not on software behaviour, so it has no requirement or test.
- [NEEDS CLARIFICATION] (AUTH) Is password reset ("forgot password") part of the MVP? The vision does not mention it.
- [NEEDS CLARIFICATION] (EXP) Can a member edit or delete an expense after saving it? Only their own, or anyone's in the family?
- [NEEDS CLARIFICATION] (ALR-001, ALR-002) "Shows once": once per family, or once to each member?
- [NEEDS CLARIFICATION] (ALR-001, ALR-002) If one expense moves spending from below 80% straight to over budget, should both alerts show, or only the over-budget one?
- [NEEDS CLARIFICATION] (ALR-001, ALR-002, BUD-002) If the budget is changed mid-month, can an alert show again?
- Other open questions are marked [NEEDS CLARIFICATION] inside each requirement above.
