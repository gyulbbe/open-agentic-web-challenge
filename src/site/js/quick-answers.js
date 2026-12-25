// Ready-made answers to the page's questions about a card, for somebody who describes a home
// of their own. Most of these questions have only a few usual answers, and a press is
// quicker than a sentence. Rents are missing here: nobody can guess those.

/** The usual answers to the question for one field, or []. `areas` are the printed names. */
export const quickAnswers = (field, areas) => ({
  home_beds: ["A studio", "1 bedroom", "2 bedrooms", "3 bedrooms"],
  home_stairs: ["No stairs", "1 flight", "2 flights", "There is a lift"],
  home_area: areas,
  want_beds_min: ["1 bedroom", "2 bedrooms", "3 bedrooms"],
  want_stairs_max: ["None", "1 flight", "2 flights", "Any floor"],
  want_areas: ["Anywhere", ...areas],
}[field] ?? []);
