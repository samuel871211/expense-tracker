This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Git Commits

- Always include a `Co-Authored-By` trailer at the end of every commit message with your current model name and effort level, e.g. `Co-Authored-By: Gemini 4 Neon (Medium)`.

## Naming Convention

- PascalCase: React Components, Types, Enum
  ```tsx
  const AppLayout: FC = () => {};
  type AdminUser = { id: string; name: string };
  ```
- UPPER_SNAKE_CASE: constants
  ```ts
  const MAX_TIMEOUT = 1000;

  // non-primitive values that use UPPER_SNAKE_CASE must add as const
  const EXAMPLE = [0, 20, 80] as const;
  const ADMIN_USER: AdminUser = { id: "123", name: "example" } as const;
  ```
- camelCase: default
  ```ts
  function getUserById(id: string) {}
  ```

## Coding Style

- Use `as const` object + derived type instead of string-literal union types or `enum`
  ```ts
  const PRIORITY = {
    high: 'high',
    medium: 'medium',
    low: 'low',
  } as const;
  type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];
  ```
- Functions with >= 3 parameters must use a single `params` object (inline callbacks and third-party signatures excepted)
  ```ts
  function toParams(params: { a: string; b: string; c: string }) {}
  ```
- React Components:
  - 無 generic：使用 `const Xxx: FC<Props>`
    ```tsx
    const AppLayout: FC<AppLayoutProps> = () => {};
    ```
  - 有 generic：使用 `function Xxx<T>(props: Props<T>)`
    ```tsx
    function FormSelect<TFieldValues extends FieldValues>(
      props: FormSelectProps<TFieldValues>,
    ) {}
    ```
- functions
  - 優先使用 `function` keyword
    ```ts
    function handleClick() {}
    ```
  - 無法使用 `function` keyword 的情境，才使用 `const` keyword
    ```ts
    const handleClick: MouseEventHandler = (e) => {};
    ```
