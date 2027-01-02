import SwiftUI
import TrainPaceCore
import WidgetKit

@main
struct TrainPaceWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "TodayWorkout", provider: Provider()) { entry in
            EntryView(entry: entry).containerBackground(.background, for: .widget)
        }
        .configurationDisplayName("Today's run")
        .description("Your run for today and the days left until your race.")
        .supportedFamilies([.systemSmall, .accessoryRectangular])
    }
}

struct Entry: TimelineEntry {
    let date: Date
    let schedule: Schedule?
    let unit: DistanceUnit

    /// Made-up plan with a run on `date`, for the placeholder and the widget gallery.
    static func sample(_ date: Date, unit: DistanceUnit) -> Entry {
        let calendar = Calendar.plan
        // Ten weeks ahead on the same weekday, so week 1 is the week of `date`.
        let race = calendar.dateComponents(
            [.year, .month, .day], from: calendar.date(byAdding: .day, value: 63, to: date)!
        )
        let run = Workout(type: .easy, label: "Easy Run", description: "", durationMin: 45, distanceKm: 8)
        let plan = TrainingPlan(
            id: "sample", name: "Marathon Plan", goalRace: "Marathon",
            raceDate: String(format: "%04d-%02d-%02d", race.year!, race.month!, race.day!),
            totalWeeks: 10,
            weeks: [TrainingWeek(
                weekNumber: 1, phase: "Base Building",
                days: RunDay.allCases.map { TrainingDay(day: $0, workout: run) }
            )],
            paces: PlanPaces(easy: "5:50–6:30", tempo: nil, interval: nil, long: nil, recovery: nil)
        )
        return Entry(date: date, schedule: Schedule(plan), unit: unit)
    }
}

struct Provider: TimelineProvider {
    private func entry(_ date: Date) -> Entry {
        let store = SharedStore()
        return Entry(date: date, schedule: store.plan.flatMap { Schedule($0) }, unit: store.unit)
    }

    func placeholder(in context: Context) -> Entry { .sample(.now, unit: SharedStore().unit) }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        let current = entry(.now)
        let hasRace = current.schedule.map { $0.daysToRace(now: current.date) >= 0 } ?? false
        // The widget gallery shows a sample run when there is no plan to show.
        completion(context.isPreview && !hasRace ? .sample(current.date, unit: current.unit) : current)
    }

    /// One entry now and one at each of the next seven midnights. The app
    /// reloads the widget when the plan changes.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let calendar = Calendar.plan
        let current = entry(.now)
        let today = calendar.startOfDay(for: current.date)
        // `startOfDay` again because some clock changes skip midnight.
        let midnights = (1...7).compactMap {
            calendar.date(byAdding: .day, value: $0, to: today).map { calendar.startOfDay(for: $0) }
        }
        let later = midnights.map { Entry(date: $0, schedule: current.schedule, unit: current.unit) }
        // Reload daily so the midnights follow a change of time zone. The later
        // entries cover a reload that the system delays.
        let reload = midnights.first ?? current.date.addingTimeInterval(86_400)
        completion(Timeline(entries: [current] + later, policy: .after(reload)))
    }
}

struct EntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry

    private var isSmall: Bool { family == .systemSmall }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let schedule = entry.schedule {
                let days = schedule.daysToRace(now: entry.date)
                if days < 0 {
                    message("Plan finished")
                } else {
                    if let today = schedule.workout(on: entry.date) {
                        run(today, in: schedule)
                    } else {
                        Text(emptyDayTitle(schedule))
                            .font(.headline)
                            .lineLimit(isSmall ? 2 : 1)
                    }
                    if isSmall {
                        Spacer(minLength: 0)
                        if let today = schedule.workout(on: entry.date), !today.isDone {
                            Button("Mark done", intent: MarkRunDoneIntent())
                                .font(.subheadline)
                        }
                    }
                    Text(countdown(days)).font(.subheadline).foregroundStyle(.secondary)
                }
            } else {
                message("No training plan")
            }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        // Widgets can't scroll, so larger text sizes would cut lines off.
        .dynamicTypeSize(...(isSmall ? DynamicTypeSize.xxLarge : DynamicTypeSize.xLarge))
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder private func run(_ today: ScheduledWorkout, in schedule: Schedule) -> some View {
        HStack {
            // The website's race label repeats the "Race day" line below.
            Text(today.workout.type == .race ? schedule.plan.goalRace : today.workout.label)
                .font(.headline)
            if today.isDone { Image(systemName: "checkmark").accessibilityLabel("Done") }
        }
        if let km = today.workout.distanceKm, km > 0 {
            Text(entry.unit.format(km: km)).font(isSmall ? .title.bold() : .body)
        }
        if isSmall, let pace = schedule.plan.pace(for: today.workout.type) {
            Text(pace.format(entry.unit)).font(.subheadline)
        }
    }

    @ViewBuilder private func message(_ title: String) -> some View {
        Text(title).font(.headline).lineLimit(isSmall ? 2 : 1)
        Text("Open TrainPace").font(.subheadline).foregroundStyle(.secondary)
    }

    private func emptyDayTitle(_ schedule: Schedule) -> String {
        if case .beforeStart(let days) = schedule.status(now: entry.date) {
            return days == 1 ? "Plan starts tomorrow" : "Plan starts in \(days) days"
        }
        return "Rest day"
    }

    private func countdown(_ days: Int) -> String {
        switch days {
        case 0: "Race day"
        case 1: "Race tomorrow"
        default: "\(days) days to race"
        }
    }
}

// The sample has a run every day for one week, then rest days until its race.
private func previewEntry(daysLater: Int = 0, change: (inout TrainingPlan) -> Void = { _ in }) -> Entry {
    let sample = Entry.sample(.now, unit: .mi)
    var plan = sample.schedule!.plan
    change(&plan)
    let date = Calendar.plan.date(byAdding: .day, value: daysLater, to: .now)!
    return Entry(date: date, schedule: Schedule(plan), unit: .mi)
}

private func allDone(_ plan: inout TrainingPlan) {
    plan.completedWorkouts = Dictionary(uniqueKeysWithValues: RunDay.allCases.map { ("1:\($0.rawValue)", "x") })
}

private func longestText(_ plan: inout TrainingPlan) {
    plan.paces.easy = "10:58–11:53 min/miles"
    for index in plan.weeks[0].days.indices {
        plan.weeks[0].days[index].workout.label = "Moderate Long Run"
        plan.weeks[0].days[index].workout.distanceKm = 32.2
    }
}

private func raceToday(_ plan: inout TrainingPlan) {
    let today = Calendar.plan.dateComponents([.year, .month, .day], from: .now)
    plan.raceDate = String(format: "%04d-%02d-%02d", today.year!, today.month!, today.day!)
    plan.totalWeeks = 1
    plan.goalRace = "Half Marathon"
    for index in plan.weeks[0].days.indices {
        plan.weeks[0].days[index].workout.type = .race
        plan.weeks[0].days[index].workout.distanceKm = 0
    }
}

#Preview("Small", as: .systemSmall) {
    TrainPaceWidget()
} timeline: {
    previewEntry()
    previewEntry(change: allDone)
    previewEntry(change: longestText)
    previewEntry(daysLater: -7)
    previewEntry(daysLater: 14)
    previewEntry(change: raceToday)
    previewEntry(daysLater: 64)
    Entry(date: .now, schedule: nil, unit: .km)
}

#Preview("Lock Screen", as: .accessoryRectangular) {
    TrainPaceWidget()
} timeline: {
    previewEntry()
    previewEntry(change: allDone)
    previewEntry(change: longestText)
    previewEntry(daysLater: -7)
    previewEntry(daysLater: 14)
    previewEntry(change: raceToday)
    previewEntry(daysLater: 64)
    Entry(date: .now, schedule: nil, unit: .km)
}
