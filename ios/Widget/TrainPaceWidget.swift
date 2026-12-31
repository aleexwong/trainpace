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
}

struct Provider: TimelineProvider {
    private func entry(_ date: Date) -> Entry {
        let store = SharedStore()
        return Entry(date: date, schedule: store.plan.flatMap { Schedule($0) }, unit: store.unit)
    }

    func placeholder(in context: Context) -> Entry { Entry(date: .now, schedule: nil, unit: .km) }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(entry(.now)) }

    /// One entry now and one at each of the next seven midnights. The app
    /// reloads the widget when the plan changes.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let calendar = Calendar.plan
        let today = calendar.startOfDay(for: .now)
        let days = (1...7).compactMap { calendar.date(byAdding: .day, value: $0, to: today) }
        completion(Timeline(entries: ([.now] + days).map(entry), policy: .atEnd))
    }
}

struct EntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let schedule = entry.schedule, schedule.daysToRace(now: entry.date) >= 0 {
                if let today = schedule.workout(on: entry.date) {
                    HStack {
                        Text(today.workout.label).font(.headline)
                        if today.isDone { Image(systemName: "checkmark").accessibilityLabel("Done") }
                    }
                    if let km = today.workout.distanceKm, km > 0 {
                        Text(entry.unit.format(km: km)).font(family == .systemSmall ? .title.bold() : .body)
                    }
                    if family == .systemSmall, let pace = schedule.plan.pace(for: today.workout.type) {
                        Text(pace.format(entry.unit)).font(.subheadline)
                    }
                } else {
                    Text("No run today").font(.headline)
                }
                if family == .systemSmall { Spacer() }
                Text(countdown(schedule.daysToRace(now: entry.date))).font(.subheadline).foregroundStyle(.secondary)
            } else {
                Text("Open TrainPace to load your plan").font(.subheadline)
            }
        }
        .minimumScaleFactor(0.8)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func countdown(_ days: Int) -> String {
        switch days {
        case 0: "Race day"
        case 1: "Race tomorrow"
        default: "\(days) days to race"
        }
    }
}
