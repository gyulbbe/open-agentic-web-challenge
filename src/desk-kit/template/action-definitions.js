// The desk's actions, once. The page registers them for its own agent, and the bridge for
// the agents of other sites.

import { Desk } from "./desk-data.js";

const text = (description, maxLength = 60) => ({ type: "string", minLength: 1, maxLength, description });

export class DeskActions {
  /** The read actions. `extra` adds what the bridge needs: availability and callers. */
  static reads(key, extra = {}) {
    return [
      {
        name: "read_swap_list",
        description: "Read this desk's public swap list. The list goes privately to the page that asked; you get only how many homes there are. Call it when somebody asks for the list or knocks.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        slyData: { reads: [], writes: [`swap_list_${key}`] },
        execute: async () => (await Desk.load()).readSwapList(),
        ...extra,
      },
      {
        name: "ask_household",
        description: "Ask what one household on this list told us it could live with. Give its home number and only those facts of the home on offer that the request states. Returns answer (yes, no or no_answer) and says, the words to pass on. Call it when somebody asks whether a home would take or accept something.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["home"],
          properties: {
            home: text("The number of the household's own home, such as SB-19.", 20),
            beds: { type: "integer", minimum: 0, maximum: 20, description: "Bedrooms in the home on offer. A studio has 0." },
            stairs: { type: "integer", minimum: 0, maximum: 30, description: "Flights of stairs up to the home on offer. 0 for none, or when a lift goes there." },
            lift: { type: "boolean", description: "True when you need a lift to reach the home on offer." },
            area: text("Area of the home on offer, such as Harbour.", 40),
            rent: { type: "integer", minimum: 1, maximum: 5000, description: "Monthly rent in pounds of the home on offer." },
            pets: { type: "boolean", description: "True when pets are allowed in the home on offer." },
            outdoor: { type: "string", enum: ["none", "balcony", "garden"], description: "Outside space of the home on offer." },
          },
        },
        slyData: { reads: [], writes: ["desk_answer"] },
        execute: async (args) => (await Desk.load()).askHousehold(args),
        ...extra,
      },
      {
        name: "find_homes",
        description: "Find homes on this desk's list, or look one up by its number. Give only the wishes the visitor named. Returns the number found and up to eight homes, and which cards do not say enough.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            home: text("Number of the one home they ask about, such as SB-19. Leave it out in a search.", 20),
            beds: { type: "integer", minimum: 0, maximum: 20, description: "Exact number of bedrooms. A studio has 0." },
            no_steps: { type: "boolean", description: "True for homes you reach without stairs, by lift or at street level." },
            area: text("Area name, such as Harbour.", 40),
            rent_max: { type: "integer", minimum: 1, maximum: 5000, description: "Highest monthly rent in pounds." },
            pets: { type: "boolean", description: "True when pets must be allowed." },
            garden: { type: "boolean", description: "True when they ask for a garden." },
            balcony: { type: "boolean", description: "True when they ask for a balcony." },
            outside: { type: "boolean", description: "True when any outside space will do." },
          },
        },
        execute: async (args) => {
          const { ids, ...result } = (await Desk.load()).findHomes(args);
          if (typeof document !== "undefined" && ids) document.dispatchEvent(new CustomEvent("desk:found", { detail: ids }));
          return result;
        },
        ...extra,
      },
      {
        name: "read_house_rules",
        description: "Read this desk's rules for a swap, how long it takes to answer, how to reach it, how a ring is handed in, and whether this desk is real. Call it for questions about any of these, also about rent arrears or a refusal.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async () => (await Desk.load()).houseRules(),
        ...extra,
      },
    ];
  }
}
