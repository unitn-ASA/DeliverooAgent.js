// import child_process in ES module
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

// absolute path, so that this script can be launched from any directory
const agentPath = fileURLToPath( new URL( './7pickup.js', import.meta.url ) );

/** @typedef {{ id: string, name: string, token: string }} Who */

const marco = { id: 'd26d57', name: 'marco',
token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImQyNmQ1NyIsIm5hbWUiOiJtYXJjbyIsInRlYW1JZCI6ImM3ZjgwMCIsInRlYW1OYW1lIjoiZGlzaSIsInJvbGUiOiJ1c2VyIiwiaWF0IjoxNzQwMDA3NjIwfQ.1lfKRxSSwj3_a4fWnAV44U1koLrphwLkZ9yZnYQDoSw'
};

const paolo = { id: '74daed', name: 'paolo',
token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Ijc0ZGFlZCIsIm5hbWUiOiJwYW9sbyIsInJvbGUiOiJ1c2VyIiwiaWF0IjoxNzQ3NzMzMTczfQ.DkbA4ADLmiWhf-EHVH27QVWN7VmT6tazJ96VVjthTGg'
};

// Start the processes
spawnProcesses( marco, paolo ); // I am marco and team mate is paolo
spawnProcesses( paolo, marco ); // I am paolo and team mate is marco

/**
 * Function to spawn child processes
 * @param {Who} me 
 * @param {Who} teamMate 
 */
function spawnProcesses( me, teamMate ) {
    
    // host and token are read by DjsConnect() from the environment (HOST, TOKEN)
    const childProcess = spawn( process.execPath, [ agentPath, '--teamId', teamMate.id ], {
        env: { ...process.env, HOST: 'https://deliveroojs.bears.disi.unitn.it', TOKEN: me.token }
    } );

    childProcess.stdout.on('data', data => {
        console.log(me.name, '>', data.toString());
    });

    childProcess.stderr.on('data', data => {
        console.error(me.name, '>', data.toString());
    });

    childProcess.on('close', code => {
        console.log(`${me.name}: exited with code ${code}`);
    });

};


