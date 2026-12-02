import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const [nodeMajor, nodeMinor] = process.versions.node
  .split('.')
  .slice(0, 2)
  .map(Number)

const minimumNode = '16.20.0'

if (nodeMajor < 16 || (nodeMajor === 16 && nodeMinor < 20)) {
  console.error(`Node.js ${minimumNode} or newer is required. Found ${process.version}.`)
  process.exit(1)
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const dependencies = [
  'typescript@latest',
  'tsx@latest',
  `@types/node@^${nodeMajor}.0.0`,
]

const npmArguments = ['install', '--save-dev', ...dependencies]

function runNpm(argumentsList, options = {}) {
  if (process.platform === 'win32') {
    return execFileSync(
      process.env.ComSpec ?? 'cmd.exe',
      ['/d', '/s', '/c', `${npmCommand} ${argumentsList.join(' ')}`],
      options,
    )
  }

  return execFileSync(npmCommand, argumentsList, options)
}

console.log(`Installing TypeScript dependencies for Node.js ${process.version}...`)
runNpm(npmArguments, { stdio: 'inherit' })

const packageJson = JSON.parse(readFileSync('package.json', 'utf8'))
const packagesWithoutSeparateTypes = new Set(['typescript', 'tsx'])
const installedTypes = new Set(
  Object.keys(packageJson.devDependencies ?? {}).filter((packageName) => packageName.startsWith('@types/')),
)
const projectPackages = [
  ...Object.keys(packageJson.dependencies ?? {}),
  ...Object.keys(packageJson.devDependencies ?? {}),
].filter(
  (packageName) =>
    !packageName.startsWith('@types/') && !packagesWithoutSeparateTypes.has(packageName),
)

function getTypesPackage(packageName) {
  if (packageName.startsWith('@')) {
    const [scope, name] = packageName.slice(1).split('/')
    return `@types/${scope}__${name}`
  }

  return `@types/${packageName}`
}

function hasBundledTypes(packageName) {
  try {
    const result = runNpm(['view', packageName, 'types', 'typings', '--json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()

    return result !== '{}' && result !== 'null' && result !== ''
  } catch {
    return false
  }
}

const missingTypes = []

for (const packageName of projectPackages) {
  if (hasBundledTypes(packageName)) {
    continue
  }

  const typesPackage = getTypesPackage(packageName)

  if (installedTypes.has(typesPackage)) {
    continue
  }

  try {
    runNpm(['view', typesPackage, 'version', '--json'], {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    missingTypes.push(`${typesPackage}@latest`)
  } catch {
    console.log(`No published TypeScript types found for ${packageName}.`)
  }
}

if (missingTypes.length > 0) {
  console.log(`Installing ${missingTypes.length} missing type package(s)...`)
  runNpm(['install', '--save-dev', ...missingTypes], { stdio: 'inherit' })
}

console.log('TypeScript dependencies are ready.')