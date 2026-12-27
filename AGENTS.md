# Plannora

- The app is an Expo phone app in `expo/` (Expo Router, NativeWind, TypeScript). There is no web app and no backend: the brief forbids accounts and cloud storage.
- All user data is one on-device record owned by `expo/lib/planner/store.ts` (AsyncStorage); screens read it with `usePlanner()` and change it only through `planner.*`, so saving and the "recorded today" mark stay in one place.
- Rules live as pure functions in `expo/lib/planner/` (recurrence, prompts, reminders, agenda, search) with tests in `planner.test.ts` (`bun test lib/planner` from `expo/`); screens hold no date maths.
- Notifications are declared once in `expo/lib/planner/notify.tsx` and derived from state with `useSchedule`; never schedule or cancel one by hand.
- Tabs are defined once in `expo/lib/tabs.ts`; both tab layouts map over it.
- `accent` (muted blue) marks what is selected; `primary` (navy) is the main action. Colours change in `global.css` and `lib/theme.ts` together.
