import SwiftUI
import TrainPaceCore

/// One run in a list. Tapping anywhere on the row marks it done or not done.
struct WorkoutRow: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize
    let item: ScheduledWorkout

    var body: some View {
        Button { model.toggle(item) } label: {
            HStack(spacing: 12) {
                Image(systemName: item.isDone ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(item.isDone ? Color.accentColor : .secondary)
                    .accessibilityHidden(true)
                // Large text sizes need the distance under the name.
                let layout = typeSize.isAccessibilitySize
                    ? AnyLayout(VStackLayout(alignment: .leading))
                    : AnyLayout(HStackLayout(spacing: 12))
                layout {
                    VStack(alignment: .leading) {
                        Text(item.workout.label).foregroundStyle(.primary)
                        Text(item.date.formatted(.dateTime.weekday().month().day()))
                            .font(.subheadline).foregroundStyle(.secondary)
                    }
                    if !typeSize.isAccessibilitySize { Spacer() }
                    if let km = item.workout.distanceKm, km > 0 {
                        Text(model.unit.format(km: km)).monospacedDigit().foregroundStyle(.secondary)
                    }
                }
                if typeSize.isAccessibilitySize { Spacer() }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityValue(item.isDone ? "Done" : "Not done")
        .accessibilityHint(item.isDone ? "Marks this run as not done" : "Marks this run as done")
    }
}
