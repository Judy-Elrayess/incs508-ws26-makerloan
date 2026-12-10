// MakerLoan prototype – demo seed data.
// Everything here is fictional demo data. Item IDs are finance asset register IDs (R14).

const SAFETY_CATEGORIES = ["Electronics kit", "Power tool"]; // need a safety briefing (R11, R12)

const SEED = {
  // Demo clock start: Monday 30 Nov 2026, 10:00
  now: "2026-11-30T10:00:00",

  // University accounts (R17). Login is simulated university single sign-on.
  users: [
    { id: "u1", uniId: "S-20231", name: "Mia Wagner",    email: "mia.wagner@uni-berlin.example",    role: "borrower", type: "Student" },
    { id: "u2", uniId: "S-20232", name: "Yusuf Demir",   email: "yusuf.demir@uni-berlin.example",   role: "borrower", type: "Student" },
    { id: "u3", uniId: "S-20233", name: "Clara Schulz",  email: "clara.schulz@uni-berlin.example",  role: "borrower", type: "Student" },
    { id: "u4", uniId: "E-10417", name: "Amira Haddad",  email: "amira.haddad@uni-berlin.example",  role: "borrower", type: "Staff" },
    { id: "u5", uniId: "S-19980", name: "Tim Braun",     email: "tim.braun@uni-berlin.example",     role: "desk",     type: "Loan desk assistant" },
    { id: "u6", uniId: "E-10002", name: "Jonas Richter", email: "jonas.richter@uni-berlin.example", role: "manager",  type: "Makerspace manager" },
    { id: "u7", uniId: "E-10310", name: "Prof. Hoffmann", email: "hoffmann@uni-berlin.example",     role: "lecturer", type: "Lecturer" }
  ],

  // Equipment, identified by finance asset register ID (R14)
  items: [
    { assetId: "FA-24-1031", name: "Arduino Starter Kit #1",       category: "Electronics kit" },
    { assetId: "FA-24-1032", name: "Arduino Starter Kit #2",       category: "Electronics kit" },
    { assetId: "FA-24-1040", name: "Raspberry Pi 5 Kit",           category: "Electronics kit" },
    { assetId: "FA-23-2210", name: "Canon EOS R50 Camera",         category: "Camera" },
    { assetId: "FA-23-2211", name: "Sony ZV-E10 Camera",           category: "Camera" },
    { assetId: "FA-22-3105", name: "Digital Multimeter",           category: "Measuring instrument" },
    { assetId: "FA-22-3106", name: "Oscilloscope (portable)",      category: "Measuring instrument" },
    { assetId: "FA-22-3120", name: "Laser Distance Meter",         category: "Measuring instrument" },
    { assetId: "FA-25-4001", name: "Meta Quest 3 VR Headset #1",   category: "VR headset" },
    { assetId: "FA-25-4002", name: "Meta Quest 3 VR Headset #2",   category: "VR headset" },
    { assetId: "FA-21-5012", name: "Cordless Drill",               category: "Power tool" },
    { assetId: "FA-21-5013", name: "Jigsaw",                       category: "Power tool" },
    { assetId: "FA-21-5020", name: "Rotary Tool (Dremel)",         category: "Power tool" },
    { assetId: "FA-24-6101", name: "Laptop – ThinkPad T14 #1",     category: "Laptop" },
    { assetId: "FA-24-6102", name: "Laptop – ThinkPad T14 #2",     category: "Laptop" }
  ],

  // Existing loans at demo start
  loans: [
    // Due tomorrow -> reminder 24 h before due (R07) appears after advancing ~14 hours
    { id: "L1", assetId: "FA-23-2210", borrowerId: "u1", borrowDate: "2026-11-24", dueDate: "2026-12-01", returnDate: null, condition: null, recordedBy: "u5" },
    // Due yesterday -> already overdue (R08), not yet past the 24 h grace
    { id: "L2", assetId: "FA-22-3106", borrowerId: "u2", borrowDate: "2026-11-23", dueDate: "2026-11-29", returnDate: null, condition: null, recordedBy: "u5" },
    // Overdue for days -> borrower blocked (R09)
    { id: "L3", assetId: "FA-24-6101", borrowerId: "u3", borrowDate: "2026-11-16", dueDate: "2026-11-26", returnDate: null, condition: null, recordedBy: "u5" },
    // Returned loan (history)
    { id: "L4", assetId: "FA-25-4001", borrowerId: "u4", borrowDate: "2026-11-10", dueDate: "2026-11-17", returnDate: "2026-11-17", condition: "Good", recordedBy: "u5" }
  ],

  reservations: [
    { id: "RS1", assetId: "FA-25-4002", borrowerId: "u4", date: "2026-11-30", status: "active" },
    { id: "RS2", assetId: "FA-23-2211", borrowerId: "u1", date: "2026-12-02", status: "active" }
  ],

  // Safety briefings already recorded (R11)
  briefings: [
    { userId: "u4", recordedBy: "u5", date: "2026-11-05" }
  ],

  notifications: [],

  // F6: lecturer course requests (R18–R22)
  courseRequests: [
    // Pending: the desk can approve or deny it (R19)
    { id: "CR1", lecturerId: "u7", course: "Robotics Lab 1", start: "2026-12-10", end: "2026-12-11", lines: [{ category: "Electronics kit", qty: 3 }], status: "pending", assigned: [], submitted: "2026-11-28" },
    // Approved: students see these cameras as "Reserved for course" on 8–9 Dec (R21)
    { id: "CR2", lecturerId: "u7", course: "Media Design", start: "2026-12-08", end: "2026-12-09", lines: [{ category: "Camera", qty: 2 }], status: "approved", assigned: ["FA-23-2210", "FA-23-2211"], submitted: "2026-11-20" }
  ]
};
