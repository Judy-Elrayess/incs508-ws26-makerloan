# Software Requirements Specification for MakerLoan

**Version 1.0**

**Prepared by:** Judy Ahmed, Malak Ehab, Maleeka Sabek, Arwa Mohamed, Gamila Yasser, Youssef Ayman, Joudy Hagar

German International University – Requirements Engineering (INCS508), Winter 2026

30 November 2026
## Revision History
| Name | Date | Reason For Changes | Version |
|------|------|--------------------|---------|
| Judy Ahmed, Malak Ehab, Maleeka Sabek, Arwa Mohamed, Gamila Yasser, Youssef Ayman , Joudy Hagar | 30 Nov 2026 | Initial version for Milestone 1 (Iteration 1) | 1.0 |

---

## 1. Introduction

### 1.1 Purpose
This document describes the requirements for MakerLoan, version 1.0 (Iteration 1). MakerLoan is a system for borrowing equipment from the university makerspace. This document covers the features F1 to F5 of the first version.


### 1.2 Document Conventions
- Features are numbered F1–F5 and requirements are numbered R01–R15.
- Each requirement shows its type: FR (functional requirement), NFR (nonfunctional requirement) or C (constraint).
- "Shall" means the system must do this.
- BG1–BG4 are the business goals from the MakerLoan case.
- Each requirement is written only once, in Section 4. Other sections mention it by its ID.

### 1.3 Intended Audience and Reading Suggestions
This document is for the makerspace manager and loan desk staff, the developers and testers of the system, and the course instructor and TAs.

Sections 1 and 2 give an overview of the system. Section 3 describes the interfaces. Section 4 has the features and their requirements. Section 5 has the other nonfunctional requirements. The appendices have the glossary and the traceability matrix. Developers and testers should read Section 4.


### 1.4 Product Scope
MakerLoan is a website for borrowing equipment from the university makerspace, like cameras, laptops, electronics kits and power tools. It replaces the paper slips and spreadsheet the loan desk uses now.

With MakerLoan, borrowers can check and reserve items online, and the loan desk can record loans and returns. The system also sends reminders, blocks late borrowers, and checks the safety briefing before power tools or electronics kits are borrowed. This supports the business goals BG1–BG4 in the case.


### 1.5 References
1. MakerLoan case description, Requirements Engineering (INCS508), GIU, Winter 2026.
2. SRS template, INCS508, Week 7 lecture.
3. PDRE lecture, INCS508, Week 8.
4. MakerLoan prototype, in the `M1/prototype` folder of our repository.

## 2. Overall Description

### 2.1 Product Perspective
MakerLoan is a new system. Before it, the loan desk used paper slips and a spreadsheet. Borrowers had to ask the desk if an item was available, and it was hard to know who had an item or which items were late.

MakerLoan works on its own, but it uses two university systems: the university account login (R13) and the finance asset register IDs for the items (R14). It also sends notifications to borrowers (R07, R08).


### 2.2 Product Functions
- **F1 – Checking Availability and Reservations:** borrowers check if an item is free on a date and reserve it (max 3 items at a time).
- **F2 – Recording Loans and Checking Item Placement:** the assistant records loans and returns, and the assistant and manager can look up any item.
- **F3 – Reminders and Overdue Handling:** the system sends reminders and late warnings, blocks late borrowers, and shows a list of late items.
- **F4 – Safety Briefing and Check-out Blocking:** borrowers can't take power tools or electronics kits without doing the safety briefing.
- **F5 – Access Rules and Performance:** borrowers log in with their university account, and the availability page loads fast.

### 2.3 User Classes and Characteristics
Students use MakerLoan to borrow items regularly, staff can also borrow items every now and then. Desk assistants and managers  can view data. Desk assistants can record loans, returns and safety briefings. The most important group is borrowers as they're the ones able to use the system for its main purpose which is organizing borrowed items.

### 2.4 Operating Environment
MakerLoan is a web app used in a browser, borrowers can check availability from anywhere, their laptops and phones. Desk assistants use it at the loan desk, on the desk computer. Since university IT controls the hosting it runs on the university's servers.

### 2.5 Design and Implementation Constraints
1) Developers must use the university account everyone has to login (see R13)
2) The item's IDs are pre-decided from the finance department list so they must be used (see R14)
3) Expensive tools and services are not to be used to stay within budget limits

### 2.6 User Documentation
Users will receive help through a short user guide as a help page inside the app and another guide for desk assistants.

### 2.7 Assumptions and Dependencies
We assume that borrowers have a phone or laptop connected to the internet. University IT provides the login system and keeps it working. The finance department keeps its asset register IDs up to date.

## 3. External Interface Requirements

### 3.1 User Interfaces
MakerLoan is a website accessed through a web browser. Borrowers use the Availability & reserve screen to check item status and make reservations. They can also use My loans & reservations to see their loans and reservations, and Notifications to view reminders and overdue warnings.

The loan desk assistant uses the Check-out screen to record loans, Check-in to record returns and item condition, Item lookup to check item status, Overdue list to view late items, and Safety briefings to record completed briefings.

The manager uses Item lookup and Overdue list, and can view the Asset register.

### 3.2 Hardware Interfaces
None.

### 3.3 Software Interfaces
MakerLoan uses the university account login system to authenticate borrowers (R13). It also uses the finance asset register IDs to identify each item (R14).

### 3.4 Communications Interfaces
MakerLoan sends email notifications to borrowers for due-date reminders and overdue warnings (R07 and R08). Borrowers can also view notifications through the Notifications screen.

## 4. System Features

### 4.1 F1 – Checking Availability and Reservations

#### 4.1.1 Description and Priority
This feature helps borrowers check if an item is available on the date they need it. Before this system, they had to ask the loan desk to check the availability for them. They can also reserve items, but each borrower can only have 3 items at the same time.

Priority: High

#### 4.1.2 Stimulus/Response Sequences
- The borrower chooses an item and a date. The system shows if the item is available.
- The borrower clicks reserve. The system keeps the item reserved for 24 hours.
- The borrower does not pick up the item within 24 hours. The system makes it available again.
- The borrower tries to reserve/borrow more than 3 items. The system does not allow it.

#### 4.1.3 Functional Requirements

- **R01 (FR):** A borrower shall be able to check an item's availability online on a date the borrower chooses
- **R02 (FR):** A borrower shall be able to reserve an item for only 24 hours on the chosen date, if not picked up the item will become available again
- **R03 (FR):** A borrower is allowed to reserve/borrow up to 3 items in total simultaneously.

### 4.2 F2 – Recording Loans and Checking Item Placement

#### 4.2.1 Description and Priority
This feature helps the loan desk assistant record which items are borrowed and returned. It also helps the assistant and manager check the item status and know who borrowed it. Before this system, the loan desk used paper slips and a spreadsheet to keep track of the loans.

Priority: High

#### 4.2.2 Stimulus/Response Sequences
- The assistant enters the item ID and borrower's details with the borrowing date and due date. The system saves the loan.
- The assistant enters the return date and chooses if the item is good or damaged. The system updates the record.
- The assistant or manager searches for an item. The system shows its status, who borrowed it and the due date.
- The assistant enters the finance asset register ID. The system uses it to identify the item.

#### 4.2.3 Functional Requirements

- **R04 (FR):** A loan desk assistant shall be able to record the item that has been borrowed, the ID and name of borrower, the borrowing date and due date
- **R05 (FR):** A loan desk assistant shall be able to record the date on which the item is returned and record the item condition with either good or damaged
- **R06 (FR):** A loan desk assistant and the manager shall be able to look up an item and check whether it's available, on loan or reserved, who has it and the due date
- **R14 (C):** The system shall use the finance asset register ID for each item

### 4.3 F3 – Reminders and Overdue Handling

#### 4.3.1 Description and Priority
This feature reminds borrowers when their return date is getting close. It also sends warnings for overdue items and blocks borrowers if they do not return the item on time.

Priority: High

#### 4.3.2 Stimulus/Response Sequences
- The due date is 24 hours away.The system sends a reminder to the borrower.
- The borrower does not return the item on time. The system sends an overdue warning.
- The borrower still does not return the item after 24 hours of being overdue. The system blocks them from borrowing or reserving other items until the overdue item is returned.
- The assistant or manager opens the overdue list. The system shows the item name, borrower name and how many days it is overdue.

#### 4.3.3 Functional Requirements

- **R07 (FR):** A borrower shall get a reminder about the due date 24 hours before
- **R08 (FR):** A borrower with an overdue item shall get a notification of a warning once the item is overdue
- **R09 (FR):** If the item still isn't returned 24 hours after it became overdue the borrower shall be blocked from reserving and borrowing until the item is returned
- **R10 (FR):** The loan desk assistant and manager shall both have access to the overdue list which contains the columns: name of the item, name of the borrower, and days it's overdue

### 4.4 F4 – Safety Briefing and Check-out Blocking

#### 4.4.1 Description and Priority
This feature makes sure that borrowers complete the safety briefing before borrowing electronics kits or power tools. It helps avoid accidents and makes sure the safety rules are followed.

Priority: High

#### 4.4.2 Stimulus/Response Sequences
- The borrower completes the safety briefing. The assistant records it in the system.
- The borrower tries to borrow a power tool or electronics kit without completing the briefing. The system blocks the check-out.

#### 4.4.3 Functional Requirements

- **R11 (FR):** A loan desk assistant shall be able to record that a borrower has completed the safety briefing for electronics kits and power tools
- **R12 (FR):** The system shall block a borrower from check-out who tries to borrow an electronics kit or power tool without completing the safety briefing first

### 4.5 F5 – Access Rules and Performance

#### 4.5.1 Description and Priority
This feature makes sure that borrowers use their university account to log in. It also makes sure the availability page opens quickly and does not take too much time.

Priority: Medium

#### 4.5.2 Stimulus/Response Sequences
- The borrower enters their university account details. The system logs them in.
- The borrower opens the availability page. The system loads the page within 3 seconds.

#### 4.5.3 Requirements

- **R13 (C):** Borrowers shall log in using their university account
- **R15 (NFR):** The availability page shall load within 3 seconds

## 5. Other Nonfunctional Requirements

### 5.1 Performance Requirements
The availability page performance requirement is specified in R15.

### 5.2 Safety Requirements
The safety controls for borrowing power tools and electronics kits are covered by R11 and R12.

### 5.3 Security Requirements
Borrowers must authenticate using their university accounts (R13). Borrowers can use borrower functions, such as checking availability, making reservations and viewing their own loans and notifications. Loan desk assistants can record loans and returns, look up items, view the overdue list and record safety briefings (R04, R05, R06, R10 and R11). The manager can look up items and view the overdue list (R06 and R10).
### 5.4 Software Quality Attributes
- **Usability:** Borrowers can check item availability and make reservations online instead of having to ask the loan desk.
- **Reliability:** Loan and return records help the loan desk keep track of item status and identify overdue items.

### 5.5 Business Rules
- **BR1 – Borrowing limit:** A borrower can have up to 3 items in total at the same time (R03).
- **BR2 – Reservation expiry:** A reserved item is held for 24 hours. If it is not picked up within that period, it becomes available again (R02).
- **BR3 – Overdue restriction:** A borrower who has not returned an item within 24 hours after it becomes overdue is blocked from borrowing and reserving until the item is returned (R09).
- **BR4 – Safety briefing:** A borrower must complete the safety briefing before checking out an electronics kit or power tool (R11 and R12).

## 6. Other Requirements
None.

## Appendix A: Glossary

- **Asset register:** The finance department's list of university assets.
- **Asset register ID:** The unique identifier assigned to an item in the finance asset register.
- **Borrower:** A student or staff member who borrows equipment from the makerspace.
- **Briefing / Safety briefing:** The safety instructions that must be completed before borrowing electronics kits or power tools.
- **Check-in:** The process of recording an item's return.
- **Check-out:** The process of recording an item's loan to a borrower.
- **Due date:** The date by which a borrowed item must be returned.
- **Loan desk assistant:** The student assistant who records loans, returns and completed safety briefings.
- **Manager:** The person responsible for managing or overseeing makerspace equipment loans.
- **Overdue:** An item that has not been returned by its due date.
- **Reservation:** A request to hold an item for a borrower for a limited period.

## Appendix B: Analysis Models

**Borrowing and return process:**

1. The borrower checks the item's availability for a chosen date and makes a reservation if the item is available (R01, R02).
2. Before check-out, the assistant checks the borrower's item limit and, when required, confirms that the safety briefing has been completed (R03, R11, R12).
3. The assistant records the loan details, including the item, borrower, borrowing date and due date (R04).
4. When the item is returned, the assistant records the return date and item condition (R05).
5. The system sends a reminder 24 hours before the due date and an overdue warning if the item is not returned on time (R07, R08).
6. If the item remains overdue for 24 hours, the system blocks the borrower from borrowing or reserving until the item is returned (R09).
7. The assistant and manager can view the overdue list (R10).

## Appendix C: To Be Determined List

- The standard loan duration for each equipment type is not specified in the case and needs to be confirmed.

## Appendix D: Traceability Matrix

| Req. | Type | Feature | Case source | Prototype |
|------|------|---------|-------------|-----------|
| R01 | FR | F1 | BG2 + availability problem | Borrower → Availability & Reserve |
| R02 | FR | F1 | BG2 + 24-hour reservation rule (team defined) | Borrower → Availability & Reserve |
| R03 | FR | F1 | Marco Rossi (student representative, fair access) + Loan limits deliberately left open + maximum 3 items per borrower (team defined)  | Availability & Reserve; Desk → Check-out |
| R04 | FR | F2 | BG1 + item tracking problem | Desk → Check-out |
| R05 | FR | F2 | BG1 + item tracking problem | Desk → Check-in |
| R06 | FR | F2 | BG1 + item tracking problem | Desk/Manager → Item lookup |
| R07 | FR | F3 | BG3 + overdue problem | Borrower → Notifications |
| R08 | FR | F3 | BG3 + overdue problem | Borrower → Notifications |
| R09 | FR | F3 | BG3 + overdue problem | Borrower → Availability; Desk → Check-out |
| R10 | FR | F3 | BG3 + manual overdue follow-up | Desk/Manager → Overdue list |
| R11 | FR | F4 | BG4 + safety briefing problem | Desk → Safety briefings |
| R12 | FR | F4 | BG4 + safety briefing problem | Desk → Check-out |
| R13 | C | F5 | University account constraint | Sign-in screen |
| R14 | C | F2 | Finance asset register constraint | Manager → Asset register |
| R15 | NFR | F5 |BG2 +  3-second page loading target (team defined) | Borrower → Availability & Reserve |
