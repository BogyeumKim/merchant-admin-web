// 생성 파일: scripts/generate-licenses.mjs가 만든다(npm run licenses, npm run build). 손으로 고치지 않는다.
export type OpenSourceLicense = {
  name: string
  version: string
  /** SPDX 식(예: "MIT", "Apache-2.0"). 패키지가 적지 않았으면 "UNKNOWN". */
  license: string
  /** LICENSE 파일의 저작권 줄(없으면 package.json author). */
  copyright: readonly string[]
}

export const OPEN_SOURCE_LICENSES: readonly OpenSourceLicense[] = [
  {
    "name": "@date-fns/tz",
    "version": "1.5.0",
    "license": "MIT",
    "copyright": [
      "Copyright © 2024 Sasha Koss"
    ]
  },
  {
    "name": "@floating-ui/core",
    "version": "1.8.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Floating UI contributors",
      "COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER"
    ]
  },
  {
    "name": "@floating-ui/dom",
    "version": "1.8.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Floating UI contributors",
      "COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER"
    ]
  },
  {
    "name": "@floating-ui/react-dom",
    "version": "2.1.9",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Floating UI contributors",
      "COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER"
    ]
  },
  {
    "name": "@floating-ui/utils",
    "version": "0.2.12",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Floating UI contributors",
      "COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER"
    ]
  },
  {
    "name": "@jridgewell/gen-mapping",
    "version": "0.3.13",
    "license": "MIT",
    "copyright": [
      "Copyright 2024 Justin Ridgewell <justin@ridgewell.name>"
    ]
  },
  {
    "name": "@jridgewell/remapping",
    "version": "2.3.5",
    "license": "MIT",
    "copyright": [
      "Copyright 2024 Justin Ridgewell <justin@ridgewell.name>"
    ]
  },
  {
    "name": "@jridgewell/resolve-uri",
    "version": "3.1.3",
    "license": "MIT",
    "copyright": [
      "Copyright 2019 Justin Ridgewell <jridgewell@google.com>"
    ]
  },
  {
    "name": "@jridgewell/sourcemap-codec",
    "version": "1.6.0",
    "license": "MIT",
    "copyright": [
      "Copyright 2024 Justin Ridgewell <justin@ridgewell.name>"
    ]
  },
  {
    "name": "@jridgewell/trace-mapping",
    "version": "0.3.31",
    "license": "MIT",
    "copyright": [
      "Copyright 2024 Justin Ridgewell <justin@ridgewell.name>"
    ]
  },
  {
    "name": "@radix-ui/number",
    "version": "1.1.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/primitive",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-accessible-icon",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-accordion",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-alert-dialog",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-arrow",
    "version": "1.1.17",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-aspect-ratio",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-avatar",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-checkbox",
    "version": "1.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-collapsible",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-collection",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-compose-refs",
    "version": "1.1.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-context",
    "version": "1.3.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-context-menu",
    "version": "2.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-dialog",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-direction",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-dismissable-layer",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-dropdown-menu",
    "version": "2.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-focus-guards",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-focus-scope",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-form",
    "version": "0.3.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-hover-card",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-id",
    "version": "1.1.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-label",
    "version": "2.1.17",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-menu",
    "version": "2.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-menubar",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-navigation-menu",
    "version": "1.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-one-time-password-field",
    "version": "0.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-password-toggle-field",
    "version": "0.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-popover",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-popper",
    "version": "1.4.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-portal",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-presence",
    "version": "1.1.11",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-primitive",
    "version": "2.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-progress",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-radio-group",
    "version": "1.5.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-roving-focus",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-scroll-area",
    "version": "1.4.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-select",
    "version": "2.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-separator",
    "version": "1.2.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-slider",
    "version": "1.6.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-slot",
    "version": "1.5.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-switch",
    "version": "1.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-tabs",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-toast",
    "version": "1.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-toggle",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-toggle-group",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-toolbar",
    "version": "1.2.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-tooltip",
    "version": "1.4.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-callback-ref",
    "version": "1.1.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-controllable-state",
    "version": "1.3.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-effect-event",
    "version": "0.0.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-escape-keydown",
    "version": "1.1.6",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-is-hydrated",
    "version": "0.1.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-layout-effect",
    "version": "1.1.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-previous",
    "version": "1.1.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-rect",
    "version": "1.1.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-use-size",
    "version": "1.1.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/react-visually-hidden",
    "version": "1.2.13",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@radix-ui/rect",
    "version": "1.1.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "@remix-run/route-pattern",
    "version": "0.22.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2025 Shopify Inc."
    ]
  },
  {
    "name": "@tailwindcss/node",
    "version": "4.3.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Tailwind Labs, Inc."
    ]
  },
  {
    "name": "@tailwindcss/oxide",
    "version": "4.3.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Tailwind Labs, Inc."
    ]
  },
  {
    "name": "@tailwindcss/vite",
    "version": "4.3.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Tailwind Labs, Inc."
    ]
  },
  {
    "name": "@tanstack/query-core",
    "version": "5.108.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Tanner Linsley"
    ]
  },
  {
    "name": "@tanstack/react-query",
    "version": "5.108.4",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021-present Tanner Linsley"
    ]
  },
  {
    "name": "aria-hidden",
    "version": "1.2.6",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Anton Korzunov"
    ]
  },
  {
    "name": "class-variance-authority",
    "version": "0.7.1",
    "license": "Apache-2.0",
    "copyright": [
      "copyright notice that is included in or attached to the work",
      "copyright license to reproduce, prepare Derivative Works of,",
      "(c) You must retain, in the Source form of any Derivative Works",
      "Copyright 2022 Joe Bell"
    ]
  },
  {
    "name": "clsx",
    "version": "2.1.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (lukeed.com)"
    ]
  },
  {
    "name": "cn",
    "version": "0.5.2",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2026 shadcn"
    ]
  },
  {
    "name": "cookie-es",
    "version": "3.1.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2012-2014 Roman Shtylman <shtylman@gmail.com>",
      "Copyright (c) 2015 Douglas Christopher Wilson <doug@somethingdoug.com>",
      "Copyright (c) 2015 Nathan Friedly <nathan@nfriedly.com> (http://nfriedly.com/)"
    ]
  },
  {
    "name": "date-fns",
    "version": "4.4.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2021 Sasha Koss and Lesha Koss https://kossnocorp.mit-license.org"
    ]
  },
  {
    "name": "detect-libc",
    "version": "2.1.2",
    "license": "Apache-2.0",
    "copyright": [
      "copyright notice that is included in or attached to the work",
      "copyright license to reproduce, prepare Derivative Works of,",
      "(c) You must retain, in the Source form of any Derivative Works",
      "Copyright {yyyy} {name of copyright owner}"
    ]
  },
  {
    "name": "detect-node-es",
    "version": "1.1.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Ilya Kantor"
    ]
  },
  {
    "name": "enhanced-resolve",
    "version": "5.27.0",
    "license": "MIT",
    "copyright": [
      "Copyright JS Foundation and other contributors"
    ]
  },
  {
    "name": "get-nonce",
    "version": "1.0.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2020 Anton Korzunov"
    ]
  },
  {
    "name": "graceful-fs",
    "version": "4.2.12",
    "license": "BlueOak-1.0.0",
    "copyright": [
      "copyright in it."
    ]
  },
  {
    "name": "jiti",
    "version": "2.7.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Pooya Parsa <pooya@pi0.io>"
    ]
  },
  {
    "name": "lightningcss",
    "version": "1.33.0",
    "license": "MPL-2.0",
    "copyright": [
      "(c) under Patent Claims infringed by Covered Software in the absence of"
    ]
  },
  {
    "name": "lucide-react",
    "version": "1.84.0",
    "license": "ISC",
    "copyright": [
      "Copyright (c) 2026 Lucide Icons and Contributors",
      "copyright notice and this permission notice appear in all copies.",
      "Copyright (c) 2013-present Cole Bemis"
    ]
  },
  {
    "name": "magic-string",
    "version": "1.4.5",
    "license": "MIT",
    "copyright": [
      "Copyright 2018 Rich Harris"
    ]
  },
  {
    "name": "radix-ui",
    "version": "1.8.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2022 WorkOS"
    ]
  },
  {
    "name": "react",
    "version": "19.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Meta Platforms, Inc. and affiliates."
    ]
  },
  {
    "name": "react-day-picker",
    "version": "10.0.2",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2014-2026 Giampaolo Bellavite <io@gpbl.dev> and contributors"
    ]
  },
  {
    "name": "react-dom",
    "version": "19.3.1",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Meta Platforms, Inc. and affiliates."
    ]
  },
  {
    "name": "react-remove-scroll",
    "version": "2.7.2",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Anton Korzunov"
    ]
  },
  {
    "name": "react-remove-scroll-bar",
    "version": "2.3.8",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Anton Korzunov <thekashey@gmail.com>"
    ]
  },
  {
    "name": "react-router",
    "version": "8.5.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) React Training LLC 2015-2019",
      "Copyright (c) Remix Software Inc. 2020-2021",
      "Copyright (c) Shopify Inc. 2022-2023"
    ]
  },
  {
    "name": "react-style-singleton",
    "version": "2.2.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Anton Korzunov"
    ]
  },
  {
    "name": "scheduler",
    "version": "0.28.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Meta Platforms, Inc. and affiliates."
    ]
  },
  {
    "name": "source-map-js",
    "version": "1.2.4",
    "license": "BSD-3-Clause",
    "copyright": [
      "Copyright (c) 2009-2011, Mozilla Foundation and contributors"
    ]
  },
  {
    "name": "tailwindcss",
    "version": "4.3.5",
    "license": "MIT",
    "copyright": [
      "Copyright (c) Tailwind Labs, Inc."
    ]
  },
  {
    "name": "tapable",
    "version": "2.3.4",
    "license": "MIT",
    "copyright": [
      "Copyright JS Foundation and other contributors"
    ]
  },
  {
    "name": "tslib",
    "version": "2.9.1",
    "license": "0BSD",
    "copyright": [
      "Copyright (c) Microsoft Corporation."
    ]
  },
  {
    "name": "tw-animate-css",
    "version": "1.4.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2025 Wombosvideo"
    ]
  },
  {
    "name": "use-callback-ref",
    "version": "1.3.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Anton Korzunov"
    ]
  },
  {
    "name": "use-sidecar",
    "version": "1.1.3",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2017 Anton Korzunov"
    ]
  },
  {
    "name": "zod",
    "version": "4.6.7",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2025 Colin McDonnell"
    ]
  },
  {
    "name": "zustand",
    "version": "5.1.0",
    "license": "MIT",
    "copyright": [
      "Copyright (c) 2019 Paul Henschel"
    ]
  }
]
