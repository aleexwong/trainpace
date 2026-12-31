# TrainPace for iOS

Shows the training plan saved on trainpace.com: today's run, the full plan, a
widget, Apple Health sync and workouts for Apple Watch. SwiftUI, iOS 17 or later.

## Run it

```bash
brew install xcodegen
cd ios && xcodegen generate && open TrainPace.xcodeproj
```

The Xcode project is generated from `project.yml` and is not in git. Run
`xcodegen generate` again after you add a file or edit `project.yml`.

Debug builds without a Firebase config use sample data. To use real accounts:

1. In the Firebase console, add an iOS app with the bundle id `com.trainpace.app`.
2. Download `GoogleService-Info.plist` into `ios/App/` (git ignores it).
3. Run `xcodegen generate`.

A real iPhone also needs a development team, set in Xcode under Signing.

## Layout

- `TrainPaceCore/`: models, dates, units and run matching. No UI, no Firebase.
  Test it with `swift test --package-path TrainPaceCore`.
- `App/`: the app. `Services/` holds Firebase, HealthKit and WorkoutKit.
- `Widget/`: reads the plan that the app saves in the App Group.
- `UITests/`: run against sample data (`-demo`).

## Rules that must match the website

- `Models.swift` and `Schedule.swift` follow `src/features/plan/types.ts` and
  `utils/planSchedule.ts`. Change both sides together.
- A finished run is one key in `completedWorkouts` ("3:Tue"), written on its own
  so that ticks from the phone and the website merge.

`.github/workflows/ios.yml` builds the app, runs the tests and uploads
screenshots on every push that changes `ios/`.
