// Gets a file from a web host. Every host has a bad moment now and then, so this asks up to
// three times before it gives up.

/** In milliseconds, before the second and the third time. */
const PAUSES = [300, 1000];

/** "Not found" is an answer, and asking again does not change it. "Too busy" is none. */
const isFinal = ({ status }) => status < 500 && status !== 429;

/**
 * @param {string|URL} address
 * @param {RequestInit} [options]
 * @returns {Promise<Response>} always a good one. It throws when there is none
 */
export async function get(address, options) {
  let why;
  for (const pause of [0, ...PAUSES]) {
    if (pause) await new Promise((resolve) => { setTimeout(resolve, pause); });
    const response = await fetch(address, options).catch((error) => { why = error; });
    if (response?.ok) return response;
    if (!response) continue;
    why = new Error(`${String(address).split("/").at(-1)} answered ${response.status}.`);
    // Nobody reads the host's excuse. Left lying there, it would keep the line busy.
    response.body?.cancel().catch(() => {});
    if (isFinal(response)) break;
  }
  throw why;
}

export const getJson = async (address, options) => (await get(address, options)).json();
