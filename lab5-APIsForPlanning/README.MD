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
  }
  h1 {
    color: var(--color-primary);
  }
  h2 {
    color: var(--color-secondary);
  }
  strong {
    color: var(--color-accent);
  }
  code {
    background: #f4f4f4;
    padding: 2px 6px;
    border-radius: 4px;
  }
  pre {
    background: #e8f3ff;
    color: #2c2c2c;
    padding: 15px;
    border-radius: 8px;
  }
  section.small {
    font-size: 22px;
  }
  section.small pre {
    font-size: 18px;
    padding: 10px;
  }
  section.small li {
    line-height: 1.25;
    margin: 0;
  }
backgroundImage: url('https://marp.app/assets/hero-background.svg')
header: 'APIs for Planning · [DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js) · [Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)'
footer: 'Marco Robol - University of Trento, A.Y. 2026/2027 - Autonomous Software Agents'
---

<!-- _class: lead -->

# APIs for Planning

Using a PDDL planner from a JavaScript agent

Slide Deck and Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)

---

<!-- _class: small -->

## The `pddl-client` library

Requires a running instance of the `planning-as-a-service` backend: https://github.com/AI-Planning/planning-as-a-service.

`npm install @unitn-asa/pddl-client@1.7.7`

```javascript
import { PddlDomain, PddlAction, PddlProblem, PddlExecutor,
         onlineSolver, Beliefset } from "@unitn-asa/pddl-client";
```

You can set the solver with `PAAS_PATH`, e.g. `PAAS_PATH=/package/dual-bfws-ffparser/solve`. The list of avilable solvers is at https://solver.planning.domains:5001/package. Not all solvers are supported by the `pddl-client` package, but you can use any solver by calling the API directly.

- By default, use the public deployment: `PAAS_HOST=https://solver.planning.domains:5001`
- Install on your machine: https://github.com/AI-Planning/planning-as-a-service: `PAAS_HOST=http://localhost:5001`
<!-- - Use disi deploy: `$ PAAS_HOST="http://planner.rtibdi.disi.unitn.it:5001" node ...` -->

---

<style scoped>
section { font-size: 20px; }
li { line-height: 1.25; margin: 0; }
</style>

## From plan library to planning

In Lab 4 plans were **hand-written** JavaScript classes in a plan library.

With a planner, the agent instead:

1. **describes** the world: a **domain** (predicates and actions) and a **problem** (objects, initial state, goal)
2. asks a **solver** for a sequence of actions reaching the goal
3. **executes** the plan, mapping each PDDL action to JavaScript code

| Step | API |
|---|---|
| Domain | `PddlDomain`, `PddlAction` (or a `.pddl` file) |
| Problem | `PddlProblem`, `Beliefset` (or a `.pddl` file) |
| Solve | `onlineSolver(domain, problem)` |
| Execute | `PddlExecutor` |

---

<!-- _class: small -->

## The *lights* example – domain and problem

`domain-lights.pddl`

```lisp
(define (domain default)
    (:requirements :strips)
    (:predicates (switched-on ?l) (switched-off ?l))
    (:action LightOn
        :parameters (?l)
        :precondition (and (switched-off ?l) )
        :effect (and (switched-on ?l) (not (switched-off ?l)) )
    )
)
```

`problem-lights.pddl`

```lisp
(define (problem default)
    (:domain default)
    (:objects light1 light2 light3)
    (:init (switched-off light1) (switched-off light2))
    (:goal (and (switched-on light1)))
)
```

---

<!-- _class: small -->

## 1. `onlineSolver` and `PddlExecutor` – `1solveAndExecute.js`

```javascript
let problem = await readFile('./problem-lights.pddl' );
let domain = await readFile('./domain-lights.pddl' );

var plan = await onlineSolver(domain, problem);
if ( ! plan ) {
    console.log('No plan found');
    return;
}
console.log( plan );

const pddlExecutor = new PddlExecutor(
    { name: 'lightOn', executor: (l)=>console.log('exec lighton '+l) }
);
pddlExecutor.exec( plan );
```

- Domain and problem are plain **strings**, here read from `.pddl` files

---

<!-- _class: small -->

## `onlineSolver` and `PddlExecutor` – Explanation

- `onlineSolver(domain, problem)` **POSTs** the request, **polls** until the result is ready, then **parses** it
- The plan is an array of steps, or `undefined` when no plan is found:

```javascript
[ { parallel: false, action: 'lighton', args: [ 'light1' ] } ]
```

- `PddlExecutor` is built with **executable actions** `{ name, executor }`
  - names are matched **case-insensitively** (`LightOn` in PDDL, `lightOn` in JS)
  - `exec(plan)` calls `executor(...args)` for each step
  - when executors return promises, sequential steps **wait** for the previous ones
  - a step with no executor is **skipped** with an error log

---

<!-- _class: small -->

## 2. `PddlProblem` – `2dynamicProblem.js`

```javascript
var pddlProblem = new PddlProblem(
    'lights',                                        // name
    'light1 light2',                                 // objects
    '(switched-off light1) (switched-on light2)',    // init
    'and (switched-on light1) (switched-on light2)'  // goal
)

let problem = pddlProblem.toPddlString();
console.log( problem );
```

```lisp
(define (problem default)
    (:domain default)
    (:objects light1 light2)
    (:init (switched-off light1) (switched-on light2))
    (:goal (and (switched-on light1) (switched-on light2)))
)
```

- The problem is **generated at runtime**: objects, init and goal can come from the agent's beliefs and desires
- Note: the goal is passed **without** the outer parentheses

---

<!-- _class: small -->

## 3. `Beliefset` – `3beliefset.js`

```javascript
const myBeliefset = new Beliefset();
myBeliefset.declare( 'switched-off light1' );
myBeliefset.undeclare( 'switched-on light1' );
myBeliefset.declare( 'switched-off light2' );

var pddlProblem = new PddlProblem(
    'lights',
    myBeliefset.objects.join(' '),
    myBeliefset.toPddlString(),
    'and (switched-on light1) (not (switched-on light2))'
)
```

- A set of **facts** (`'predicate arg1 arg2'`), each one true or false
- `declare(fact, value = true)` / `undeclare(fact)`; returns `true` if something **changed**
- Arguments are added to `objects` **automatically**
- `toPddlString()` → `(switched-off light1) (not (switched-on light1)) (switched-off light2)`
- `check(positive, fact)` uses the **closed world assumption**: unknown facts are false

---

<!-- _class: small -->

## 4. `PddlAction` – `4domain.js`

```javascript
const lightOn = new PddlAction(
    'lightOn',                                          // name
    '?l',                                               // parameters
    'and (switched-off ?l)',                            // precondition
    'and (switched-on ?l) (not (switched-off ?l))',     // effect
    async ( l ) => console.log( 'exec lightOn', l )     // executor
);
console.log( lightOn.toPddlString() )
console.log( PddlAction.tokenize( lightOn.precondition ) )
console.log( PddlAction.tokenize( lightOn.effect ) )
```

- A `PddlAction` holds both the **PDDL definition** and the **JS executor**
- `tokenize` parses a PDDL expression into nested arrays:

```javascript
[ 'and', [ 'switched-on', '?l' ], [ 'not', [ 'switched-off', '?l' ] ] ]
```

---

<!-- _class: small -->

## `PddlDomain` – Solve and execute

```javascript
var pddlDomain = new PddlDomain( 'lights', lightOn )

let problem = pddlProblem.toPddlString();
let domain = pddlDomain.toPddlString();

var plan = await onlineSolver( domain, problem );
if ( ! plan ) {
    console.log('No plan found');
    return;
}

const pddlExecutor = new PddlExecutor( lightOn );
pddlExecutor.exec( plan );
```

- `PddlDomain(name, ...actions)` **derives the predicates** from preconditions and effects of the actions
- The same `PddlAction` objects are passed to `PddlExecutor`: definition and implementation stay **together**
- `saveToFile()` (both domain and problem) writes `./tmp/<name>.pddl`, useful for debugging

---

<!-- _class: small -->

## Towards Deliveroo – `domain-deliveroo.pddl`

```lisp
(:predicates
    (tile ?t) (delivery ?t) (agent ?a) (parcel ?p) (me ?a)
    (at ?agentOrParcel ?tile)
    (right ?t1 ?t2) (left ?t1 ?t2) (up ?t1 ?t2) (down ?t1 ?t2) )

(:action right
    :parameters (?me ?from ?to)
    :precondition (and (me ?me) (at ?me ?from) (right ?from ?to) )
    :effect (and (at ?me ?to) (not (at ?me ?from)) )
)
```

- The **map** becomes facts: tiles and adjacency (`right t1 t2`, …)
- The **beliefs** become facts: `me`, `at`, `parcel`, `delivery`
- Only `right` is defined: add `left`, `up`, `down`, `pickup`, `putdown`
- `domain-deliveroojs-crates.pddl`: a variant with **crates** pushed onto yellow tiles (`pushRight`)

---

<!-- _class: small -->

## Planning inside the BDI loop – `PddlMove`

```javascript
class PddlMove extends Plan {
    static isApplicableTo ( go_to, x, y ) { return go_to == 'go_to'; }

    async execute ( go_to, x, y ) {
        var pddlProblem = new PddlProblem( 'deliveroo',
            myBeliefset.objects.join(' '), myBeliefset.toPddlString(),
            'and (at me '+x+'_'+y+')' )
        var plan = await onlineSolver( domain, pddlProblem.toPddlString() );
        if ( this.stopped ) throw ['stopped'];
        const pddlExecutor = new PddlExecutor( /* right, left, up, down */ );
        await pddlExecutor.exec( plan );
    }
}
```

- `lab5-APIsForPlanning/intention_revision.js` contains a **sketch** of this plan, not yet in the plan library
- Planning is **slow** (network round trip): check `stopped` after solving; beliefs may be **outdated**

---

<!-- _class: small -->

## Exercises

- Complete `domain-deliveroo.pddl` with all moves, `pickup` and `putdown`
- Keep a `Beliefset` of the map (tiles, adjacency) and of `me`/parcels, updated by `onSensing`
- Implement `PddlMove` and add it to the plan library **before** `BlindMove` (used as fallback)
- Make executors call `socket.emitMove(...)` and **fail** (throw) when a move fails
- What happens if the world changes while executing a plan? When should the agent **replan**?
- Set up a **local** planning service and compare planning times

---

<!-- _class: lead -->

# Questions?

Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)
