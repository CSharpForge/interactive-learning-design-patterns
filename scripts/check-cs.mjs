// Compiles every C# snippet in src/lessons/code with the .NET SDK, so no lesson shows code that does not build.
// Each file gets its own namespace (snippets reuse class names). Run with `npm run check:cs`; needs `dotnet` on the PATH.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const src = new URL('../src/lessons/code/', import.meta.url)
const files = readdirSync(src).filter((f) => f.endsWith('.cs'))
const dir = mkdtempSync(join(tmpdir(), 'check-cs-'))
try {
  writeFileSync(join(dir, 'Snippets.csproj'), `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Library</OutputType>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  </PropertyGroup>
</Project>
`)
  for (const f of files) {
    const ns = 'Snippet_' + f.replace(/\.cs$/, '').replace(/[^A-Za-z0-9]/g, '_')
    writeFileSync(join(dir, f), `namespace ${ns};\n\n${readFileSync(new URL(f, src), 'utf8')}`)
  }
  execFileSync('dotnet', ['build', '--nologo', '-v', 'q', '-clp:ErrorsOnly'], { cwd: dir, stdio: 'inherit', env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' } })
  console.log(`check:cs: ${files.length} snippets compile.`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
