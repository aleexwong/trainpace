# TrainPace for iOS

Shows the training plan saved on trainpace.com: today's run, the full plan, a
widget, Apple Health sync and workouts for Apple Watch. SwiftUI, iOS 17 or later.

## Run it

You need a Mac with Xcode 16.2 or later.

```bash
brew install xcodegen
cd ios && xcodegen generate && open TrainPace.xcodeproj
```

The Xcode project is generated from `project.yml` and is not in git. Run
`xcodegen generate` again after you add a file or edit `project.yml`.

Debug builds without a Firebase config use sample data. Release builds need the
config. To use real accounts (the app signs in with email and password only):

1. In the Firebase console, add an iOS app with the bundle id `com.trainpace.app`.
2. Download `GoogleService-Info.plist` into `ios/App/` (git ignores it).
3. Run `xcodegen generate`.

A real iPhone also needs a development team. Add your team id to `settings.base`
in `project.yml` (`DEVELOPMENT_TEAM: ABCDE12345`). A team picked in Xcode is
lost the next time you generate the project.

## Layout

- `TrainPaceCore/`: models, dates, units and run matching. No UI, no Firebase.
  Test it with `swift test --package-path TrainPaceCore`.
- `App/`: the app. `Services/` holds Firebase, HealthKit and WorkoutKit.
- `Shared/`: actions for Siri, Shortcuts and the widget's button. They save a tick
  in the App Group, and the app uploads it the next time it opens.
- `Widget/`: reads the plan that the app saves in the App Group.
- `UITests/`: run against sample data (`-demo`).

## Rules that must match the website

- `Models.swift` and `Schedule.swift` follow `src/features/plan/types.ts` and
  `utils/planSchedule.ts`. Change both sides together.
- A finished run is one key in `completedWorkouts` ("3:Tue"), written on its own
  so that ticks from the phone and the website merge.

## Privacy

`App/PrivacyInfo.xcprivacy` and `Widget/PrivacyInfo.xcprivacy` declare what the
app collects and why it uses UserDefaults. Update them when that changes, and
keep the App Privacy answers in App Store Connect the same.

## CI

`.github/workflows/ios.yml` runs on every push that changes `ios/` or the
workflow. It runs the core tests, builds the app, runs the UI tests and uploads
screenshots. It does not sign or upload a release. App Store uploads need Xcode
26 or later.
