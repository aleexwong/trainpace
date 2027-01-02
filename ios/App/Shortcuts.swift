import AppIntents

/// Phrases that work in Siri and Spotlight without any setup.
struct TrainPaceShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: TodaysRunIntent(),
            phrases: ["What's my run today in \(.applicationName)", "Get today's run in \(.applicationName)"],
            shortTitle: "Today's run", systemImageName: "figure.run"
        )
        AppShortcut(
            intent: MarkRunDoneIntent(),
            phrases: ["Mark today's run done in \(.applicationName)", "Mark my run done in \(.applicationName)"],
            shortTitle: "Mark run done", systemImageName: "checkmark"
        )
    }
}
