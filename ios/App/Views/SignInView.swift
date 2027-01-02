import SwiftUI

struct SignInView: View {
    @Environment(AppModel.self) private var model
    @State private var email = ""
    @State private var password = ""
    @State private var message: String?
    @State private var busy = false
    @FocusState private var focus: Field?

    private enum Field { case email, password }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Email", text: $email)
                        .textContentType(.username)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .focused($focus, equals: .email)
                        .submitLabel(.next)
                        .onSubmit { focus = .password }
                    SecureField("Password", text: $password)
                        .textContentType(.password)
                        .focused($focus, equals: .password)
                        .submitLabel(.go)
                        .onSubmit { signIn() }
                } footer: {
                    if let message { Text(message) }
                }
                Section {
                    Button { signIn() } label: {
                        Text("Sign in").frame(maxWidth: .infinity)
                            .overlay(alignment: .trailing) { if busy { ProgressView() } }
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                    .tint(Color.buttonFill)
                    .disabled(!canSignIn)
                    .listRowInsets(EdgeInsets())
                    .listRowBackground(Color.clear)
                }
                Section {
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
            .onChange(of: message) { _, message in
                if let message { AccessibilityNotification.Announcement(message).post() }
            }
        }
    }

    private var canSignIn: Bool { !email.isEmpty && !password.isEmpty && !busy }

    private func signIn() {
        guard canSignIn else { return }
        run(failure: "Couldn't sign in. Check your email and password.") {
            try await model.signIn(email: email, password: password)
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
