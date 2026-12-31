import SwiftUI

struct SignInView: View {
    @Environment(AppModel.self) private var model
    @State private var email = ""
    @State private var password = ""
    @State private var message: String?
    @State private var busy = false

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Email", text: $email)
                        .textContentType(.username)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    SecureField("Password", text: $password)
                        .textContentType(.password)
                } footer: {
                    if let message { Text(message) }
                }
                Section {
                    Button("Sign in") {
                        run(failure: "Couldn't sign in. Check your email and password.") {
                            try await model.signIn(email: email, password: password)
                        }
                    }
                    .disabled(email.isEmpty || password.isEmpty || busy)
                    Button("Reset password") {
                        run(failure: "Couldn't send the email. Check the address.") {
                            try await model.resetPassword(email: email)
                            message = "Check your email for a link to reset your password."
                        }
                    }
                    .disabled(email.isEmpty || busy)
                }
            }
            .navigationTitle("TrainPace")
        }
    }

    private func run(failure: String, _ action: @escaping () async throws -> Void) {
        busy = true
        message = nil
        Task {
            do { try await action() } catch { message = failure }
            busy = false
        }
    }
}
