# ChoreStar UI regression checks

## Web

Start the web app locally and have Chrome installed. In a second terminal run

```sh
cd chorestar-nextjs
npm run test:e2e:ui
```

Set `PLAYWRIGHT_BASE_URL` for another local port. This suite has its own Playwright config. It skips the recording suite’s account setup and teardown. The public pages run against the local app. Kid Mode uses synthetic browser sessions and intercepted API responses, including the Ocean theme and team challenge. The suite does not verify backend entitlements or charge a payment method.

## Signed-in web checks

Run `npm run test:e2e:accounts` in `chorestar-nextjs` with the normal local app running. This uses the existing Playwright account configuration (`TEST_USER_EMAIL`, `TEST_USER_PASSWORD`, `TEST_FAMILY_CODE` and `TEST_CHILD_PIN`). The test expects a Premium demo parent with two children, at least one chore due today and an active kid login. Only loopback web servers are accepted. The app still uses its configured backend.

The parent check compares the family total against the visible chores, tests the Left to do filter and opens the child’s week. A separate check simulates pending and approved rows in the browser without saving anything. The parent check also opens a template without saving, checks all eight settings tabs and verifies Premium controls. It substitutes two Free entitlement responses in the browser to check new and grandfathered theme access. The kid check signs in and logs out without completing a chore. This command does not run the plan-switching suites, send invitations or initiate checkout. Keep account details and browser sessions out of source control.

## iOS and Android

Use a test device with the latest app installed and English selected. From the repository root, run the matching command on a signed-out device with no remembered family code.

```sh
maestro --device <ios-udid> test ChoreStar-iOS/maestro/kid-keypad.yaml
maestro --device <android-serial> test ChoreStar-Android-Native/maestro/kid-keypad.yaml
```

Each flow stops at four digits before submitting the sample PIN. For the phone layout check, sign into Kid Mode with a test family, scroll to the top of the dashboard in portrait and run the same command with `kid-header-phone.yaml`. It checks that the greeting sits below the exit control. Use a compact phone because tablets allow a side-by-side layout.

The iOS demo flows have separate prerequisites. Start `kid-mode-on-device.yaml` on the signed-in demo parent’s Home screen. Use `kid-login-nav.yaml` only on a disposable simulator because it clears app state. Run `routine-run.yaml` only with a demo child whose Morning Routine can be completed.

## Web release checks

The family dashboard account test also opens the Premium family recap, reads badges and toggles Dashboard Studio on the disposable browser profile. Dashboard Studio preferences live in the browser. Replaying a family win opens the challenge editor for review. It does not automatically create another challenge or credit a reward.

The production build deliberately returns 404 for both design previews. Run the preview tests on a development server. For a production build on a loopback port, use the following playbook in the web directory with PLAYWRIGHT_BASE_URL set to that port.

```sh
npm run test:e2e:ui -- entry.spec.ts website.spec.ts seo.spec.ts themes.spec.ts kid-mode.spec.ts
npm run test:e2e:accounts
```

Check that the public sitemap contains the themes gallery, the private previews remain unavailable, and the PNG endpoint returns an image for a request such as `/api/pets/art?style=soft-v1&species=owl&hat=crown`. Older app versions can continue requesting the default illustrated PNG.
