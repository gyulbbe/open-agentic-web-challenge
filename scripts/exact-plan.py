"""The best set of rings, worked out exactly as an integer program with the HiGHS solver.

Reads {"homes": n, "plans": {key: [[home, ...], ...]}} from standard input and prints
{key: households that move}. With "seconds" it stops after so many of them for each plan, and
prints {key: [households that move in the best plan so far, what no plan can beat]}.
Needs Python with scipy 1.9 or newer.
"""

import json
import sys

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import csr_matrix


def best(rings, homes, seconds=None):
    if not rings:
        return 0 if seconds is None else [0, 0]
    rows = [home for ring in rings for home in ring]
    columns = [number for number, ring in enumerate(rings) for _ in ring]
    holds = csr_matrix((np.ones(len(rows)), (rows, columns)), shape=(homes, len(rings)))
    answer = milp(
        -np.array([len(ring) for ring in rings], float),
        constraints=LinearConstraint(holds, -np.inf, 1),
        integrality=np.ones(len(rings)),
        bounds=Bounds(0, 1),
        options={} if seconds is None else {"time_limit": seconds},
    )
    if seconds is not None:
        return [0 if answer.x is None else round(-answer.fun), int(-answer.mip_dual_bound + 1e-6)]
    if answer.status != 0:
        raise SystemExit(f"No proven best plan: {answer.message}")
    return round(-answer.fun)


task = json.load(sys.stdin)
json.dump({key: best(rings, task["homes"], task.get("seconds")) for key, rings in task["plans"].items()}, sys.stdout)
