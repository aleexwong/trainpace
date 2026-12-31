// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "TrainPaceCore",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "TrainPaceCore", targets: ["TrainPaceCore"])],
    targets: [
        .target(name: "TrainPaceCore"),
        .testTarget(name: "TrainPaceCoreTests", dependencies: ["TrainPaceCore"]),
    ]
)
