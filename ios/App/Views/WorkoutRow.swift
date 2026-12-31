import SwiftUI
import TrainPaceCore

/// One run in a list. Tapping anywhere on the row marks it done or not done.
struct WorkoutRow: View {
    @Environment(AppModel.self) private var model
    let item: ScheduledWorkout

    var body: some View {
        Button { model.toggle(item) } label: {
            HStack(spacing: 12) {
                Image(systemName: item.isDone ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(item.isDone ? Color.accentColor : .secondary)
                VStack(alignment: .leading) {
                    Text(item.workout.label).foregroundStyle(.primary)
                    Text(item.date.formatted(.dateTime.weekday().month().day()))
                        .font(.subheadline).foregroundStyle(.secondary)
                }
                Spacer()
                if let km = item.workout.distanceKm, km > 0 {
                    Text(model.unit.format(km: km)).monospacedDigit().foregroundStyle(.secondary)
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(item.isDone ? .isSelected : [])
    }
}
