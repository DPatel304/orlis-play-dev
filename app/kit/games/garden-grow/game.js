/* Garden Grow: touch the little seedlings and they burst into flowers; now and then a golden butterfly floats by, from either side (so the child on the left doesn't get them all). */
Orlis.play({
  "title": "Garden Grow", "secs": 90, "scene": "meadow",
  "hint": "Touch the seedlings!", "hintIcon": "seedling", "hintFor": 8, "card": "reach", "cardFor": 8,
  "team": true, "goal": { "score": 60 },
  "shape": { "surprise": "rush", "say": "Butterfly time!", "finale": "Grow them all!" },
  "things": [
    { "name": "seed", "piece": "seedling", "size": 0.1, "appears": { "every": 1.2, "everyEnd": 0.6, "from": "anywhere", "max": 7 }, "moves": "bob",
      "rules": [
        { "when": "touched", "then": [{ "spawn": "flower" }, "score", { "sound": "bloom" }, "vanish"] },
        { "when": "age", "after": 9, "then": ["vanish"] }
      ] },
    { "name": "flower", "piece": ["tulip", "sunflower", "flower"], "size": 0.14, "after": 600, "appears": { "every": 30, "max": 1 }, "moves": "stay",
      "rules": [ { "when": "age", "after": 2.5, "then": ["sparkle", "vanish"] } ] },
    { "name": "butterfly", "piece": "butterfly", "size": 0.11, "sway": 0.06, "flips": true, "after": 12, "rush": 4,
      "appears": { "every": 14, "everyEnd": 8, "from": "left", "max": 1 }, "moves": "drift", "speed": 0.07,
      "rules": [ { "when": "touched", "then": ["sparkle", { "score": 3 }, { "sound": "chime" }, "vanish"] } ] },
    { "name": "butterfly2", "piece": "butterfly", "size": 0.11, "sway": 0.06, "flips": true, "after": 19, "rush": 4,
      "appears": { "every": 14, "everyEnd": 8, "from": "right", "max": 1 }, "moves": "drift", "speed": 0.07,
      "rules": [ { "when": "touched", "then": ["sparkle", { "score": 3 }, { "sound": "chime" }, "vanish"] } ] }
  ]
});
