const { spawn } = require('child_process');

/**
 * Runs a command with a safety timeout to catch accidental infinite loops
 * or runaway resource usage during grammar generation or testing.
 */
function runCommand(command, args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const fullCommand = [command, ...args.map((arg) => (arg.includes(' ') ? `"${arg}"` : arg))].join(' ');
    console.log(`\x1b[36m[SafeRun]\x1b[0m Executing: ${fullCommand}`);

    const child = spawn(fullCommand, {
      shell: true,
      stdio: 'inherit',
      env: { ...process.env, PAGER: 'cat' },
    });

    const timer = setTimeout(() => {
      console.error(`\x1b[31m[Critical Warning]\x1b[0m Timeout of ${timeoutMs / 1000}s exceeded!`);
      child.kill('SIGKILL');
      reject(new Error('Timeout'));
    }, timeoutMs);

    child.on('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Command exited with error code ${code}`));
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('Usage: node scripts/safe-run.js <command> [args...]');
    process.exit(1);
  }

  try {
    await runCommand(args[0], args.slice(1));
  } catch (err) {
    console.error(`\x1b[31m[Fail]\x1b[0m ${err.message}`);
    process.exit(1);
  }
}

main();
