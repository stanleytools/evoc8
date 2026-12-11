// Compiles the C# projects and finds what was built. Not part of any exercise.
const fs = require('fs');
const path = require('path');
const { run } = require('./proc');

const ROOT = path.join(__dirname, '..', '..');

const PROJECTS = {
  api: { name: 'Workshop.Api', path: 'src/Workshop.Api/Workshop.Api.csproj' },
  functions: { name: 'FunctionRunner', path: 'tools/FunctionRunner/FunctionRunner.csproj' },
};

function dotnetEnv(extra) {
  return {
    ...process.env,
    DOTNET_NOLOGO: '1',
    DOTNET_CLI_TELEMETRY_OPTOUT: '1',
    DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
    ...extra,
  };
}

/** Turns the compiler's first error into one short line. */
function firstBuildError(output) {
  const lines = output.split('\n').map((line) => line.trim());
  const line = lines.find((entry) => /: error /.test(entry)) || lines.find((entry) => /error/i.test(entry));
  if (!line) return 'the build failed';
  const match = line.match(/([^\\/]+)\((\d+),\d+\): error (\w+): (.*?)(\s+\[[^\]]+\])?$/);
  if (match) return `${match[1]} line ${match[2]}: ${match[4]} (${match[3]})`;
  return line.replace(/\s+\[[^\]]+\]$/, '').slice(0, 220);
}

async function build(key) {
  const project = PROJECTS[key];
  const result = await run(
    'dotnet',
    ['build', project.path, '-nologo', '-v:q', '-clp:NoSummary', '-tl:off'],
    { cwd: ROOT, env: dotnetEnv(), timeoutMs: 600000 },
  );
  if (result.missing) return { ok: false, error: 'the dotnet command was not found' };
  if (result.code === 0) return { ok: true, error: '' };
  return { ok: false, error: firstBuildError(`${result.stdout}\n${result.stderr}`) };
}

/** Finds a built program under .build/bin/<project>/. */
function findDll(key) {
  const { name } = PROJECTS[key];
  const start = path.join(ROOT, '.build', 'bin', name);
  let newest = null;
  const walk = (folder) => {
    let entries;
    try {
      entries = fs.readdirSync(folder, { withFileTypes: true });
    } catch (error) {
      return;
    }
    for (const entry of entries) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === `${name}.dll`) {
        const modified = fs.statSync(full).mtimeMs;
        if (!newest || modified > newest.modified) newest = { full, modified };
      }
    }
  };
  walk(start);
  return newest ? newest.full : null;
}

module.exports = { ROOT, PROJECTS, dotnetEnv, build, findDll, firstBuildError };
