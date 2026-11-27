---
marp: true
theme: default
paginate: true
style: |
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
  :root {
    --color-primary: #00C853;
    --color-secondary: #6C63FF;
    --color-accent: #FF6D00;
  }
  section {
    font-family: 'Inter', sans-serif;
    font-size: 24px;
  }
  li { line-height: 1.15; margin: 0; }
  p { margin: 0.4em 0; }
  h1 {
    color: var(--color-primary);
  }
  h2 {
    color: var(--color-secondary);
  }
  strong {
    color: var(--color-accent);
  }
  section code {
    background: #e0e0e0;
    color: #2c2c2c;
    padding: 2px 6px;
    border-radius: 4px;
  }
  section pre code {
    background: transparent;
    padding: 0;
  }
  pre {
    background: #e8f3ff;
    color: #2c2c2c;
    padding: 15px;
    border-radius: 8px;
  }
header: 'First Challenge · [DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js) · [Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)'
---

<!-- _class: lead -->

# First Challenge - November 26th, 2026

Testing your agents togheter in the Deliveroo.js environment, no matter the performance or the final results, the goal of this challenge is to test and improve your agents in an environment with multiple agents.

Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)

---

## Scenarios of increasing complexity

1. Simple:
    - Player capacity set to infinite (-1)
    - Tiles `0` black - non walkable tiles , `1` green - spawning tiles, `2` red - delivery tiles, `3` white - walkable tiles

2. Medium:
    - Player capacity set to infinite (-1)
    - `↑`, `↓`, `←`, `→` arrows - cannot be entered in the opposite direction of the arrow (cannot be entered from the neigbour indicated by the arrow)

3. Extreme (still not the focus of this first challenge):
    - Player capacity set to a finite value (`1`, `2`, `3`, ...)
    - Crates that can be pushed on yellow tiles
    - Yellow tiles `5` (or `5!` which indicates the crate initial position)

```javascript
socket.onConfig( ( config ) => {
    console.log( 'playerCapacity', config.GAME.player.capacity );
} );`
```

---

## How does it work?

- Each team will have the possibility to play with one agent at a time;
- You will execute your agent from your machine, connecting on https://deliveroojs.bears.disi.unitn.it, please check it works for you;
- Each scenario will be played for 3-5 minutes each by all the teams;
- After each match each team will be assigned with a score based on the position

This is not mandatory for the course, but it is a good opportunity to test your agents in a more realistic environment and also to have fun together!

## Enrollment

To participate in the challenge, please fill the form at this link: https://forms.gle/SES4mZjSyXtpuLYM8

---

<!-- _class: lead -->

# Questions?

Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)
