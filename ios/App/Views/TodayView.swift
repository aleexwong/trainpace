import SwiftUI
import TrainPaceCore

struct TodayView: View {
    @Environment(AppModel.self) private var model
    let schedule: Schedule
    @State private var sending = false
    @State private var sent: [ScheduledWorkout] = []
    @State private var sentUnit: DistanceUnit?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    if let today = schedule.workout(on: model.now) {
                        TodayWorkout(item: today, pace: schedule.plan.pace(for: today.workout.type))
                    } else {
                        Text(emptyDayTitle).font(.largeTitle.bold())
                            .accessibilityAddTraits(.isHeader)
                    }
                }
                .listRowSeparator(.hidden)

                if model.canConnectHealth {
                    Button("Mark runs done from Apple Health", systemImage: "heart") {
                        Task { await model.connectHealth() }
                    }
                }

                if !upcoming.isEmpty {
                    Section("Next 7 days") {
                        ForEach(upcoming) { WorkoutRow(item: $0) }
                        watchButton
                    }
                } else {
                    watchButton
                }
            }
            .listStyle(.plain)
            .navigationTitle(countdown)
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    @ViewBuilder private var watchButton: some View {
        let workouts = model.watchWorkouts
        if !workouts.isEmpty {
            let isSent = sent == workouts && sentUnit == model.unit
            Button(isSent ? "Sent to Apple Watch" : "Send to Apple Watch",
                   systemImage: isSent ? "checkmark" : "applewatch") {
                sending = true
                let unit = model.unit
                Task {
                    if await model.sendToWatch() {
                        sent = workouts
                        sentUnit = unit
                    }
                    sending = false
                }
            }
            .disabled(sending || isSent)
        }
    }

    private var upcoming: [ScheduledWorkout] {
        schedule.workouts.filter { (1...7).contains(schedule.days(from: model.now, to: $0.date)) }
    }

    private var emptyDayTitle: String {
        if case .beforeStart(let days) = schedule.status(now: model.now) {
            return days == 1 ? "Your plan starts tomorrow" : "Your plan starts in \(days) days"
        }
        return "Rest day"
    }

    private var countdown: String {
        switch schedule.daysToRace(now: model.now) {
        case 0: "\(schedule.plan.goalRace) today"
        case 1: "\(schedule.plan.goalRace) tomorrow"
        case let days: "\(schedule.plan.goalRace) in \(days) days"
        }
    }
}

private struct TodayWorkout: View {
    @Environment(AppModel.self) private var model
    let item: ScheduledWorkout
    let pace: PaceRange?

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Today").foregroundStyle(.secondary)
                Text(item.workout.label).font(.largeTitle.bold())
                    .accessibilityAddTraits(.isHeader)
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .firstTextBaseline, spacing: 16) { targets }
                    VStack(alignment: .leading) { targets }
                }
                .font(.title2).monospacedDigit()
            }
            if !item.workout.description.isEmpty { Text(item.workout.description) }
            if item.isDone {
                Button { model.toggle(item) } label: {
                    Label("Done", systemImage: "checkmark").frame(maxWidth: .infinity)
                        .foregroundStyle(Color.primary)
                }
                .buttonStyle(.bordered)
                .accessibilityHint("Marks this run as not done")
            } else {
                Button { model.toggle(item) } label: {
                    Text("Mark done").frame(maxWidth: .infinity)
                }
                .buttonStyle(.borderedProminent)
                .tint(Color.buttonFill)
            }
        }
        .controlSize(.large)
        .padding(.vertical, 8)
    }

    @ViewBuilder private var targets: some View {
        if let km = item.workout.distanceKm, km > 0 { Text(model.unit.format(km: km)) }
        if let pace { Text(pace.format(model.unit)) }
    }
}
