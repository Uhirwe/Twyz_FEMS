/**
 * Frees FEMS dev ports on Windows when a previous npm run dev was not stopped cleanly.
 */
const { execSync } = require('child_process');

const PORTS = [3000, 3001, 3002, 3003, 3004, 3005, 3006, 3007];

const getListeningPids = (port) => {
  try {
    const output = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
    const pids = new Set();
    for (const line of output.split('\n')) {
      if (!line.includes('LISTENING')) continue;
      const pid = line.trim().split(/\s+/).pop();
      if (pid && /^\d+$/.test(pid)) pids.add(pid);
    }
    return [...pids];
  } catch {
    return [];
  }
};

let stopped = 0;

for (const port of PORTS) {
  for (const pid of getListeningPids(port)) {
    try {
      execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
      console.log(`Stopped PID ${pid} on port ${port}`);
      stopped += 1;
    } catch {
      console.warn(`Could not stop PID ${pid} on port ${port}`);
    }
  }
}

if (stopped === 0) {
  console.log('No FEMS backend processes found on ports 3000-3007.');
} else {
  console.log(`Done. Freed ${stopped} process(es). You can now run: npm run dev`);
}
