// The desk that the kit starts from: a fifth landlord for the made-up town of Saltmere.
// On the four lists of the town no ring closes for Maya in HR-12. With NL-02 one does
// (tests/notebook.test.mjs), so whoever makes this desk can watch it matter.

export const ABOUT = {
  key: "net_loft_homes", name: "Net Loft Homes", short: "Net Loft", prefix: "NL", kind: "Housing charity", place: "Saltmere",
  tagline: "Flats over the old net lofts, and a few houses by the canal.",
  about: "Tenants who want to swap put a card on this list. We never print names or addresses.",
  theme: "coop", layout: "cards",
  areas: { harbour: "Harbour", ropewalks: "Ropewalks", canalside: "Canalside", millrace: "Millrace", hill: "St Brigid's Hill", northgate: "Northgate" },
  rules: { spareRooms: 1, perRoom: 2 },
  ruleWords: ["A swap may leave you with one spare bedroom at most.", "No more than two people to a bedroom.", "Rent must be up to date before anybody moves.", "Nobody may pay, or ask for, money to swap."],
  replyDays: 42,
  contact: {},
  madeUp: true,
  finder: "https://gyulbbe.github.io/open-agentic-web-challenge/",
};

export const SHEET = `ref,home_beds,home_area,home_stairs,home_lift,home_rent,home_pets,home_outdoor,people,rooms_needed,want_beds_min,want_beds_max,want_areas,want_stairs_max,want_lift_ok,want_rent_max,want_pets,want_outdoor,move_from,move_to,note,would_stairs_max,would_rent_max,would_areas,would_say
NL-01,1,Harbour,2,no,421,no,none,3,2,2,2,"Harbour, Canalside",1,yes,540,no,no,2027-02-01,2027-06-30,The cot is in the hall.,2,,,"Yes, two flights would do, if there is room for the pram downstairs."
NL-02,3,Canalside,0,no,548,yes,garden,2,1,1,1,Harbour,4,yes,450,no,no,2027-02-01,2027-06-30,"The children have moved out. We miss the boats, and we don't mind stairs.",,,,
NL-03,2,Ropewalks,1,no,489,yes,balcony,4,3,3,3,"Ropewalks, Canalside, Millrace",2,yes,640,yes,no,2027-03-01,2027-07-31,The dog comes too.,,680,Northgate,
NL-04,2,Harbour,0,yes,517,no,balcony,1,1,1,2,any,1,yes,470,no,yes,2027-01-15,,,,,,
`;
