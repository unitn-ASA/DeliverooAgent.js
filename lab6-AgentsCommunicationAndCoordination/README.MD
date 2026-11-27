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
header: 'Agents Communication and Coordination · [DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js) · [Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)'
footer: 'Marco Robol - University of Trento, A.Y. 2026/2027 - Autonomous Software Agents'
---

<!-- _class: lead -->

# Agents Communication and Coordination

Exchanging messages between Deliveroo.js agents

Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)

---

<style scoped>
section { font-size: 24px; }
li { line-height: 1.25; margin: 0; }
</style>

## The assignment

1. `1say.js` – send a message to **someone**
2. `2shout.js` – send a message to **everyone**
3. `3ask.js` – send a message to someone and **wait for an answer**
4. `4reply.js` – listen to received messages and **reply** if possible
5. Share your **position** and your **observations** with your team-mate
6. Share your **beliefset** with your team-mate
7. `7pickup.js` – coordinate on **who** is going to pick up a parcel
8. Coordinate to cross a **narrow and long corridor**
9. Define different **roles** between the two of you and cooperate

---

## The messaging API

| Method | Receivers | Returns |
|---|---|---|
| `emitSay(toId, msg)` | one agent | `'successful'` / `'failed'` |
| `emitShout(msg)` | all agents | status |
| `emitAsk(toId, msg)` | one agent | the **reply** |
| `onMsg(callback)` | – | listens to all of the above |

- `msg` can be **any** JSON-serializable value: a string, an object, an array
- Messages are routed by the **server**: agents do not need to see each other
- Addressing is by agent **id** (e.g. `'0a582d'`), not by name

---

<!-- _class: small -->

## 1. Say – `1say.js`

```javascript
import { DjsConnect } from "@unitn-asa/deliveroo-js-sdk/client";

const socket = DjsConnect('https://deliveroojs.bears.disi.unitn.it/?name=teller');

await socket.me;

await socket.emitSay( '0a582d', {
    hello: 'stranger 0a582d',
    iam: 'teller',
    id: socket.id
} );

process.exit();
```

- `await socket.me` waits until the agent is **authenticated**: sending before would fail
- The message is an **object**: structure it so the receiver can parse it
- `process.exit()` after the message has been delivered: the agent only talks

---

<!-- _class: small -->

## 2. Shout – `2shout.js`

```javascript
const socket = DjsConnect('https://deliveroojs.bears.disi.unitn.it/?name=shouter');

await socket.me;

await socket.emitShout( process.argv[2] || 'hello everyone' );

process.exit();
```

```bash
node 2shout.js "anybody carrying parcels?"
```

- A **broadcast** to every connected agent, including those of other teams
- Useful for announcements, not for private coordination: **anybody** can read (and lie)

---

<!-- _class: small -->

## 3. Ask – `3ask.js`

```javascript
const socket = DjsConnect(
    'https://deliveroojs.bears.disi.unitn.it/?name=asker'
)

await socket.me;

let reply = await socket.emitAsk( '0a582d', 'are you script 4reply?' );
console.log(reply);

process.exit();
```

- `emitAsk` returns a promise resolved with the **reply** of the receiver
- The asker is **blocked** (on this `await`) until the answer arrives

---

<!-- _class: small -->

## 4. Reply – `4reply.js`

```javascript
const socket = DjsConnect( 'https://deliveroojs.bears.disi.unitn.it', '<token of 0a582d>' )

await socket.me;

socket.onMsg( async (id, name, msg, reply) => {
    console.log("new msg received from", name+':', msg);
    if (reply) {
        let answer = 'hello '+name+', this is the reply. Do you need anything?';
        console.log("my reply: ", answer);
        try { reply(answer) } catch (error) { console.error(error) }
    }
});
```

- The callback receives the sender `id` and `name`, the `msg`, and a `reply` function
- `reply` is defined **only for asks**: say and shout cannot be answered
- Connecting with a **token** gives a fixed id, so that `1say.js` and `3ask.js` can address it

---

<!-- _class: small -->

## Ask and reply – Explanation

- The server forwards the ask and waits for the reply for **1 second**
  - after that, the asker receives the string **`'timeout'`**
  - `'timeout'` is **truthy**: check replies strictly, e.g. `reply === true`
  - if the receiver is **not connected**, the ask may never resolve: add your own timeout

```javascript
const timeout = new Promise( res => setTimeout( () => res('timeout'), 1000 ) );
const reply = await Promise.race( [ socket.emitAsk( id, msg ), timeout ] );
```

- The receiver should reply **quickly**: do not await long actions before calling `reply`
- Define a **protocol**: message types, expected replies, what to do on timeout

---

<!-- _class: small -->

## 5–6. Sharing beliefs with a team-mate

A possible message format:

```javascript
socket.onSensing( ( { self, parcels, agents } ) => {
    socket.emitSay( teamMateId, {
        type: 'beliefs',
        me: { x: self.x, y: self.y },
        parcels, agents
    } );
} );

socket.onMsg( ( id, name, msg ) => {
    if ( id != teamMateId || msg?.type != 'beliefs' ) return;
    // merge into my beliefs: positions are relative to the time of sending
} );
```

- Filter by **sender id**: only trust your team-mate
- Merge, don't overwrite: received beliefs may be **older** than yours
- Sending at every sensing is simple but chatty: send only what **changed**

---

<!-- _class: small -->

## 7. Coordinated pickup – `7pickup.js`, the asking side

```javascript
client.onSensing( async ({parcels}) => {
    if ( parcels.length > 0  && ! currentIntention) {
        let parcel = parcels[0];
        if ( pickupCoordination[parcel.id] ) return;   // already assigned

        const reply = await client.emitAsk( teamAgentId, { action: 'pickup', parcelId: parcel.id } );

        if ( reply === true ) {
            if ( ! pickupCoordination[parcel.id] ) {
                pickupCoordination[parcel.id] = client.id;   // assign parcel to me
                currentIntention = client.emitMove( 'down' );
                await currentIntention;
                currentIntention = null;
            } else console.log( "meanwhile I let my team-mate pick it up. Coordinate again?" );
        } else console.log( `We agreed: teamMate will do the pickup`, parcel.id );
    }
})
```

---

<!-- _class: small -->

## 7. Coordinated pickup – the replying side

```javascript
client.onMsg( async (id, name, msg, reply) => {
    if ( isPickupMsg(msg) ) {
        // wait a random time, in case the other agent is also asking
        await new Promise( resolve => setTimeout(resolve, Math.random()*50) );
        if (reply) {
            if ( pickupCoordination[msg.parcelId] == client.id ) {
                reply( false );   // no, I'm already picking up this parcel
            } else if ( pickupCoordination[msg.parcelId] == id || ! pickupCoordination[msg.parcelId] ) {
                pickupCoordination[msg.parcelId] = id;   // parcel assigned to the other agent
                reply( true );    // yes, go ahead
            }
        }
    }
});
```

- `isPickupMsg(msg)` checks that the message is `{ action: 'pickup', parcelId }`
- `pickupCoordination` maps each parcel id to the agent **in charge** of it

---

<!-- _class: small -->

## Coordinated pickup – Explanation

- Both agents run the **same code**: each one both asks and replies
- If both see the parcel at the same time, they **ask each other** concurrently
  - each replying side assigns the parcel to the **other** and says yes
  - each asking side then finds the parcel already assigned: **nobody** picks it up
  - the random delay makes this less likely, but does not prevent it
- Ideas to break the symmetry:
  - a fixed **priority** (e.g. lower id wins ties)
  - **distance-based** bids: the nearest agent gets the parcel
  - a **leader** that assigns parcels to the team
- `emitMove('down')` is a placeholder: plug in the intention revision of Lab 4

---

<!-- _class: small -->

## Running the team – `7index.js`

```javascript
const agentPath = fileURLToPath( new URL( './7pickup.js', import.meta.url ) );

spawnProcesses( marco, paolo ); // I am marco and team mate is paolo
spawnProcesses( paolo, marco ); // I am paolo and team mate is marco

function spawnProcesses( me, teamMate ) {
    const childProcess = spawn( process.execPath, [ agentPath, '--teamId', teamMate.id ], {
        env: { ...process.env, HOST: 'https://deliveroojs.rtibdi.disi.unitn.it', TOKEN: me.token }
    } );
    childProcess.stdout.on('data', data => console.log(me.name, '>', data.toString()) );
}
```

- Each agent receives its **own token** (env `TOKEN`, read by `DjsConnect()`) and its **team-mate id** (`--teamId`, parsed with `argparse`)
- Tokens give **fixed ids**, so each agent knows how to address the other

---

<!-- _class: small -->

## Exercises

- **5–6**: share position, observations and the whole beliefset with your team-mate
- Fix the **symmetric deadlock** of `7pickup.js` with a tie-breaking rule
- **8**: two agents must cross a **narrow, long corridor** in opposite directions – who goes first, who waits or steps aside?
- **9**: define **roles** (e.g. one collects, one delivers, handing parcels over in the middle) and cooperate
- Integrate messages with the **BDI** loop: received messages become beliefs, or new options
- Teams compete: opponents can **message you** too, and names are not unique – trust the sender **id** set by the server, never the name or the content

---

<!-- _class: lead -->

# Questions?

Code: [https://github.com/unitn-ASA/DeliverooAgent.js](https://github.com/unitn-ASA/DeliverooAgent.js)
Deliveroo.js: [https://github.com/unitn-ASA/Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js)
