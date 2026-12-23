import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import license from 'rollup-plugin-license'
import type { Plugin } from 'vite'

/** 화면(`/menu/app-info/licenses`)이 같은 출처에서 받는 파일 이름. 빌드 산출물 맨 위(`dist/`)에 두고 `/web/open-source-licenses.json`으로 서빙된다. */
const OPEN_SOURCE_LICENSES_FILE = 'open-source-licenses.json'

type OpenSourceLicense = {
  name: string
  version: string
  license: string
  copyright: string[]
}

/**
 * 저작권 줄에서 이메일·주소를 뺀다. 고지에는 저작권자 이름·연도면 충분하고, 앱 화면에 개인 연락처를 싣지 않는다
 * (개인정보 금지 규칙). "Name <a@b.c> (https://…)" → "Name".
 */
function stripContacts(line: string): string {
  return (
    line
      .replace(/<[^>]*>/g, '')
      .replace(/\((?:https?:\/\/|mailto:)[^)]*\)/gi, '')
      // "(lukeed.com)"처럼 괄호 안 도메인만 있는 연락처
      .replace(/\(\s*[\w-]+(?:\.[\w-]+)+\/?\s*\)/g, '')
      .replace(/\b(?:https?:\/\/|www\.)\S+/gi, '')
      .replace(/\S+@\S+\.\S+/g, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([,.])/g, '$1')
      .trim()
  )
}

/** LICENSE 본문의 "Copyright ..." 줄. 없으면 package.json author 이름. */
function copyrightLines(licenseText: string | null, authorName: string | undefined): string[] {
  const lines = (licenseText ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    // 저작권 표시 줄만: "Copyright (c)|©|연도 …", "© 연도", "(c) 연도". 본문의 "copyright notice …"·"COPYRIGHT HOLDERS …"는 뺀다.
    .filter((line) => /^copyright\s+(?:\(c\)|©|\d{4})|^(?:©|\(c\))\s*\d{4}/i.test(line))
    .map(stripContacts)
  if (lines.length > 0) return [...new Set(lines)]
  return authorName ? [`Copyright (c) ${stripContacts(authorName)}`] : []
}

/** `@import 'pkg/...'`의 패키지 이름(`@scope/name` 포함). 상대 경로는 null. */
const packageNameOf = (specifier: string) => /^(@[^/]+\/[^/]+|[^./@][^/]*)/.exec(specifier)?.[1] ?? null

/**
 * 진입 CSS가 `@import`로 가져온 패키지(tailwindcss·tw-animate-css·shadcn 등). Tailwind 플러그인이 CSS 안에서 풀어 버려
 * 번들 모듈 목록에 잡히지 않지만 그 CSS는 산출물에 들어가므로 고지에 넣는다. 손으로 목록을 두지 않고 index.css에서 읽는다.
 */
function cssImportedPackages(root: string): OpenSourceLicense[] {
  const css = readFileSync(path.join(root, 'src/index.css'), 'utf8')
  const names = new Set(
    [...css.matchAll(/@import\s+['"]([^'"]+)['"]/g)].flatMap((match) => packageNameOf(match[1]) ?? []),
  )
  return [...names].map((name) => {
    const dir = path.join(root, 'node_modules', name)
    const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')) as {
      version?: string
      license?: string
      author?: string | { name?: string }
    }
    const licenseFile = readdirSync(dir).find((entry) => /^licen[cs]e(\.|$)/i.test(entry))
    const authorName = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
    return {
      name,
      version: pkg.version ?? '',
      license: pkg.license ?? 'UNKNOWN',
      copyright: copyrightLines(licenseFile ? readFileSync(path.join(dir, licenseFile), 'utf8') : null, authorName),
    }
  })
}

/** 저장소에 파일로 넣은 그림 아이콘(`src/shared/ui/color-icons`). npm 패키지가 아니라 번들 목록에 잡히지 않는다. */
function colorIconsLicenses(root: string): OpenSourceLicense[] {
  return [
    { name: 'Fluent UI System Icons', version: '1.1.316', file: 'LICENSE' },
    { name: 'Fluent Emoji', version: '1.2.6', file: 'LICENSE-emoji' },
  ].map(({ name, version, file }) => {
    const text = readFileSync(path.join(root, 'src/shared/ui/color-icons', file), 'utf8')
    return { name, version, license: 'MIT', copyright: copyrightLines(text, undefined) }
  })
}

/**
 * 오픈소스 고지 목록. `rollup-plugin-license`가 **번들에 실제로 들어간 모듈**(트리 셰이킹 뒤 남은 코드)의 패키지만 모으고,
 * 이 플러그인이 이름·버전·라이선스·저작권 줄만 골라 `dist/open-source-licenses.json`으로 낸다.
 * 빌드 도구·devDependency·번들에 안 들어간 하위 의존성은 빠진다. 진입 CSS가 가져온 패키지는 따로 더한다.
 *
 * 목록은 번들이 끝나야 알 수 있어 JS 모듈로 넣지 못한다: 화면은 같은 출처에서 이 파일을 받는다(CSP connect-src 'self').
 * 개발 서버에는 번들이 없으므로 마지막 `npm run build`의 파일을 주고, 없으면 빈 목록(화면은 빈 상태)을 준다.
 */
export function openSourceLicensesPlugin(root: string): Plugin[] {
  let entries: OpenSourceLicense[] = []

  const collector = license({
    thirdParty: {
      multipleVersions: true,
      output: (dependencies) => {
        const bundled = dependencies.flatMap(({ name, version, license, licenseText, author }) =>
          name
            ? [
                {
                  name,
                  version: version ?? '',
                  license: license ?? 'UNKNOWN',
                  copyright: copyrightLines(licenseText, author?.name),
                },
              ]
            : [],
        )
        const seen = new Set(bundled.map((entry) => entry.name))
        entries = [
          ...bundled,
          ...cssImportedPackages(root).filter((entry) => !seen.has(entry.name)),
          ...colorIconsLicenses(root),
        ].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
      },
    },
  }) as Plugin

  return [
    { ...collector, apply: 'build' },
    {
      name: 'korpay-open-source-licenses',
      // generateBundle은 플러그인 순서대로 돈다: collector(위)가 `entries`를 채운 뒤 여기서 파일로 낸다.
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: OPEN_SOURCE_LICENSES_FILE, source: JSON.stringify(entries) })
        this.info(`open-source licenses: ${entries.length} packages`)
      },
      configureServer(server) {
        const builtFile = path.join(root, 'dist', OPEN_SOURCE_LICENSES_FILE)
        // 화면은 `BASE_URL`(`/web/`) 아래 주소로 받는다. 이 미들웨어는 Vite의 base 처리보다 먼저 돌므로 접두를 붙여 건다.
        server.middlewares.use(`${server.config.base}${OPEN_SOURCE_LICENSES_FILE}`, (_request, response) => {
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-store')
          response.end(existsSync(builtFile) ? readFileSync(builtFile) : '[]')
        })
      },
    },
  ]
}
