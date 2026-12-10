# MakerLoan – Prototype

A clickable prototype of MakerLoan, the equipment loan system for the university makerspace.
It runs entirely in the browser with simulated data. Nothing needs to be installed.

## How to run

1. Open `index.html` in Chrome, Edge or Firefox (double-click the file).
2. Sign in with one of the demo university accounts on the sign-in screen.

Data is kept in the browser while you click around. To start the demo again from the beginning, sign out and click **Reset demo data** on the sign-in screen.

**Demo clock:** time-based rules (24-hour reservation hold, reminders, overdue warnings, blocking) use a simulated clock shown in the top bar. Use **+1 hour** and **+1 day** to move time forward.

Every screen shows the requirement IDs it covers as purple tags (for example `R04`). The **Requirements map** tab lists every active requirement with where and how to see it.

## Demo accounts

| Account | Role | Situation at demo start |
|---|---|---|
| Mia Wagner | Student (borrower) | 2 of 3 items in use; camera due tomorrow; no safety briefing |
| Yusuf Demir | Student (borrower) | Oscilloscope overdue since yesterday |
| Clara Schulz | Student (borrower) | Laptop overdue for several days (blocked) |
| Amira Haddad | Staff (borrower) | Safety briefing completed |
| Tim Braun | Loan desk assistant | Check-out, check-in, lookup, overdue list, safety briefings, course requests |
| Jonas Richter | Makerspace manager | Lookup, overdue list, asset register |
| Prof. Hoffmann | Lecturer | Course requests: "Robotics Lab 1" pending, "Media Design" approved (cameras, 8–9 Dec) |

## Demo script (Iteration 2)

F5 was removed in Iteration 2 (R13 and R15 deleted). Its behaviour is now covered by R16 (F1) and R17 (F2).

| Feature | Req. | Steps |
|---|---|---|
| F1 | R01 | Sign in as **Mia** → *Availability & reserve* → change the date. Each item shows Available / On loan / Reserved on that date. |
| F1 | R02 | Click **Reserve** on an item. Then click **+1 day** and open *My loans & reservations*: the reservation is *expired* and the item is available again. |
| F1 | R03 | As Mia (2/3), reserve one item → 3/3 and all Reserve buttons are disabled. At the desk, a further check-out for Mia is refused. Lecturer course requests are not limited (see F6). |
| F1 | R16 | *Availability & reserve*: the load time is shown under the table (target under 3 seconds). |
| F2 | R04 | Sign in as **Tim** → *Check-out* → choose borrower, item and due date → loan recorded with item, borrower ID and name, borrowing date and due date. |
| F2 | R05 | *Check-in* → choose condition Good/Damaged → **Record return**. Return date and condition are saved. |
| F2 | R06 | *Item lookup* → search e.g. "camera" → status, who has it, due date. |
| F2 | R14 | Every item is shown with its finance asset register ID (FA-…). Manager → *Asset register*. |
| F2 | R17 | Sign-in screen: sign in with a university email/account; there are no MakerLoan passwords (simulated single sign-on). |
| F3 | R07 | Sign in as Mia → **+1 day** → *Notifications*: reminder that the camera is due. |
| F3 | R08 | Sign in as **Yusuf** → *Notifications*: overdue warning. |
| F3 | R09 | Sign in as **Clara**: Reserve is disabled and a "Blocked" label is shown. At the desk, her check-out is refused. Record her laptop return at *Check-in* → she is unblocked. |
| F3 | R10 | Tim or Jonas → *Overdue list*: item name, borrower name, days overdue. |
| F4 | R11 | Tim → *Safety briefings* → choose a borrower → **Record briefing completed**. |
| F4 | R12 | Tim → *Check-out* → Mia + Cordless Drill → blocked (no briefing). Record Mia's briefing (R11) and try again → loan recorded. |
| F6 | R18 | Sign in as **Prof. Hoffmann** → *Course requests* → enter course name, item types + quantities (use "+ Add another item type"), first and last date → **Submit request**. |
| F6 | R19 | Sign in as **Tim** → *Course requests* → **Approve** or **Deny** a pending request. |
| F6 | R20 | As Prof. Hoffmann, choose a first date less than 7 days after the demo date → the request is rejected. |
| F6 | R21 | After approving "Robotics Lab 1", sign in as Mia → *Availability & reserve* → pick 10 Dec: the Arduino kits show "Reserved for course" and cannot be reserved. (Seeded: cameras on 8 Dec.) |
| F6 | R22 | Sign in as Prof. Hoffmann → *Notifications*: a notification for each approved or denied request. |

## Files

- `index.html` – page shell
- `styles.css` – layout and styling
- `data.js` – demo data (accounts, items, existing loans, reservations, briefings)
- `app.js` – all prototype logic and screens

## Simulated parts

University login, the finance asset register, and notifications (shown as an in-app inbox) are simulated; the prototype does not connect to real university systems.
