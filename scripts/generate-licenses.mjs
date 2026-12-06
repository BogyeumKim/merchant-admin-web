// 오픈소스 라이선스 목록 생성(앱 정보 → 오픈소스 라이선스 화면).
// package.json `dependencies`와 그 하위 의존성(운영 의존성 트리)의 이름·버전·라이선스 종류·저작권 줄을
// node_modules의 package.json과 LICENSE 파일에서 읽어 정적 TS 파일로 쓴다. 새 패키지·네트워크 없이 동작한다.
// 화면은 이 파일을 import만 한다(외부 주소를 열지 않는다: CSP 'self'). `npm run build`가 먼저 이 스크립트를 돌린다.
// 출력은 이름순·시각 없음이라 의존성이 그대로면 결과도 같다(바뀌면 커밋할 diff로 드러난다).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const outFile = path.join(root, 'src/features/menu/generated/open-source-licenses.ts')

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

/** Node 해석 규칙처럼 `from` 폴더에서 위로 올라가며 `node_modules/<name>`을 찾는다. 없으면(설치 안 된 선택 의존성) null. */
function findPackageDir(name, from) {
  let dir = from
  for (;;) {
    const candidate = path.join(dir, 'node_modules', name, 'package.json')
    if (existsSync(candidate)) return path.dirname(candidate)
    const parent = path.dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

const licenseText = (pkg) => {
  if (typeof pkg.license === 'string') return pkg.license
  if (pkg.license && typeof pkg.license.type === 'string') return pkg.license.type
  if (Array.isArray(pkg.licenses)) return pkg.licenses.map((entry) => entry.type ?? entry).join(' OR ')
  return 'UNKNOWN'
}

/**
 * 저작권 줄에서 이메일·연락처 주소를 뺀다. 고지에는 저작권자 이름·연도면 충분하고, 앱 화면에 개인 연락처를 싣지 않는다
 * (개인정보 금지 규칙). "Name <a@b.c> (https://…)" → "Name".
 */
function stripContacts(line) {
  return line
    .replace(/<[^>]*>/g, '')
    .replace(/\((?:https?:\/\/|mailto:)[^)]*\)/gi, '')
    .replace(/\S+@\S+\.\S+/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.])/g, '$1')
    .trim()
}

/** LICENSE 파일의 "Copyright ..." 줄. 없으면 package.json author. */
function copyrightLines(dir, pkg) {
  const file = readdirSync(dir).find((entry) => /^licen[cs]e(\.|$)/i.test(entry))
  const lines = file
    ? readFileSync(path.join(dir, file), 'utf8')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => /^(copyright|\(c\)|©)/i.test(line))
    : []
  if (lines.length > 0) return [...new Set(lines.map(stripContacts))]
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
  return author ? [`Copyright (c) ${stripContacts(author)}`] : []
}

const rootPkg = readJson(path.join(root, 'package.json'))
const seen = new Map()
const queue = Object.keys(rootPkg.dependencies ?? {}).map((name) => ({ name, from: root }))

while (queue.length > 0) {
  const { name, from } = queue.shift()
  const dir = findPackageDir(name, from)
  if (!dir) continue
  const pkg = readJson(path.join(dir, 'package.json'))
  const key = `${pkg.name}@${pkg.version}`
  if (seen.has(key)) continue
  seen.set(key, {
    name: pkg.name,
    version: pkg.version,
    license: licenseText(pkg),
    copyright: copyrightLines(dir, pkg),
  })
  // 선택 의존성(optionalDependencies)은 넣지 않는다: 대개 OS별 네이티브 바이너리(빌드 도구용)라 만드는 기기마다 결과가 달라진다.
  for (const dep of Object.keys(pkg.dependencies ?? {})) {
    queue.push({ name: dep, from: dir })
  }
}

const entries = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))

const source = `// 생성 파일: scripts/generate-licenses.mjs가 만든다(npm run licenses, npm run build). 손으로 고치지 않는다.
export type OpenSourceLicense = {
  name: string
  version: string
  /** SPDX 식(예: "MIT", "Apache-2.0"). 패키지가 적지 않았으면 "UNKNOWN". */
  license: string
  /** LICENSE 파일의 저작권 줄(없으면 package.json author). */
  copyright: readonly string[]
}

export const OPEN_SOURCE_LICENSES: readonly OpenSourceLicense[] = ${JSON.stringify(entries, null, 2)}
`

writeFileSync(outFile, source)
console.log(`open-source licenses: ${entries.length} packages → ${path.relative(root, outFile)}`)
