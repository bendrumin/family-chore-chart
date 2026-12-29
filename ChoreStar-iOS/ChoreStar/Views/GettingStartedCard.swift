import SwiftUI

/// Setup checklist for new families on the parent dashboard. Derives its
/// five steps (the web card's, in the web card's order) live from manager state, walks the parent to the next one,
/// and gets out of the way for good once the funnel is complete (or the
/// parent hides it). Never shown to kid sessions or shared members: they
/// joined a family that already runs.
struct GettingStartedCard: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @AppStorage("gettingStartedHidden") private var hidden = false
    @State private var copiedCode = false
    @State private var pin = ""
    @State private var savingPin = false
    @State private var pinError: String?
    @State private var starterFor: Child?
    @State private var showingKidMode = false
    @State private var showingKidDevice = false
    @State private var showingStarterRoutines = false

    private var progress: GettingStartedProgress {
        GettingStartedProgress(
            hasKids: !manager.children.isEmpty,
            hasChores: !manager.chores.isEmpty,
            hasPin: !manager.childIdsWithPin.isEmpty,
            hasCompletion: !manager.choreCompletions.isEmpty
                || !manager.weekCompletions.isEmpty
                || !manager.pendingCompletions.isEmpty
                || !manager.achievements.isEmpty,
            hasRoutine: !manager.routines.isEmpty
        )
    }

    private var firstKid: Child? { manager.children.first }
    private var firstName: String {
        firstKid.map { $0.name.split(separator: " ").first.map(String.init) ?? $0.name } ?? String(localized: "Your kid")
    }

    private var stepLabels: [String] {
        [
            String(localized: "Add a kid"),
            String(localized: "Give them chores"),
            String(localized: "Give them their own login"),
            String(localized: "Let them check one off"),
            String(localized: "Add a routine for the tricky part of the day"),
        ]
    }

    var body: some View {
        let progress = self.progress

        if hidden || manager.isChildSession || manager.isSharedMember || !manager.initialDataLoaded {
            EmptyView()
        } else if progress.allDone {
            // Funnel complete: remember that so the card never comes back.
            EmptyView().onAppear { hidden = true }
        } else {
            VStack(alignment: .leading, spacing: 16) {
                HStack(alignment: .top) {
                    Text("Set it up once and the chart runs itself")
                        .font(.display(17, weight: .bold))
                        .foregroundColor(.choreStarTextPrimary)

                    Spacer()

                    Button { hidden = true } label: {
                        Text("Hide").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
                    }
                        .font(.caption)
                        .fontWeight(.semibold)
                        .foregroundColor(.choreStarTextSecondary)
                }

                ForEach(0..<GettingStartedProgress.stepCount, id: \.self) { index in
                    stepRow(index: index, done: progress.steps[index], progress: progress)
                }
            }
            .padding(20)
            .background(Color.choreStarCardBackground)
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .strokeBorder(Color.choreStarPrimary.opacity(0.25), lineWidth: 1)
            )
            .sheet(item: $starterFor) { kid in
                NavigationStack { StarterChoresView(child: kid) { starterFor = nil } }
            }
            .sheet(isPresented: $showingKidMode) { ChildAuthView() }
            .sheet(isPresented: $showingKidDevice) { KidDeviceView() }
            .sheet(isPresented: $showingStarterRoutines) { StarterRoutinesView() }
        }
    }

    @ViewBuilder
    private func stepRow(index: Int, done: Bool, progress: GettingStartedProgress) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: done ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 22))
                .foregroundColor(done ? .choreStarSuccess : .choreStarTextSecondary.opacity(0.4))
                .accessibilityLabel(done ? "Done" : "Not done yet")

            VStack(alignment: .leading, spacing: 8) {
                Text(stepLabels[index])
                    .font(.body)
                    .fontWeight(.semibold)
                    .foregroundColor(done ? .choreStarTextSecondary : .choreStarTextPrimary)
                    .strikethrough(done, color: .choreStarTextSecondary.opacity(0.5))

                // Only the next actionable step gets its helper UI.
                if index == progress.nextStep {
                    stepAction(index: index)
                }
            }
        }
    }

    private func primary(_ title: String) -> some View {
        Text(title)
            .font(.subheadline)
            .fontWeight(.bold)
            .foregroundColor(.white)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(Color.choreStarFill)
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private func hint(_ text: String) -> some View {
        Text(text)
            .font(.caption)
            .foregroundColor(.choreStarTextSecondary)
            .fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder
    private func stepAction(index: Int) -> some View {
        switch index {
        case 1:
            if let kid = firstKid {
                VStack(alignment: .leading, spacing: 8) {
                    hint(String(localized: "Three chores picked for \(firstName)'s age, ready with one tap. Change any of them later."))
                    Button { starterFor = kid } label: { primary(String(localized: "Pick \(firstName)'s first chores")) }
                        .accessibilityIdentifier("gettingStarted.starterChores")
                    NavigationLink(destination: ChildDetailView(child: kid)) {
                        Text("Or write your own")
                            .font(.caption)
                            .fontWeight(.semibold)
                            .foregroundColor(.choreStarPrimary)
                    }
                }
            }
        case 2:
            if let kid = firstKid {
                VStack(alignment: .leading, spacing: 8) {
                    hint(String(localized: "A 4-digit PIN lets \(firstName) sign in on this phone or their own tablet and check off their own chores. No email."))
                    let layout = dynamicTypeSize.isAccessibilitySize
                        ? AnyLayout(VStackLayout(alignment: .leading, spacing: 10))
                        : AnyLayout(HStackLayout(spacing: 10))
                    layout {
                        SecureField(String(localized: "4-digit PIN"), text: $pin)
                            .keyboardType(.numberPad)
                            .textContentType(.oneTimeCode)
                            .font(.system(.body, design: .monospaced))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 9)
                            .frame(maxWidth: dynamicTypeSize.isAccessibilitySize ? .infinity : 150)
                            .background(Color.choreStarPrimary.opacity(0.08))
                            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            .onChange(of: pin) { _, new in
                                let digits = String(new.filter(\.isNumber).prefix(6))
                                if digits != new { pin = digits }
                            }
                            .accessibilityIdentifier("gettingStarted.pin")
                        Button {
                            Task { await savePin(for: kid) }
                        } label: {
                            primary(savingPin ? String(localized: "Saving…") : String(localized: "Set PIN"))
                        }
                        .disabled(pin.count < 4 || savingPin)
                        .opacity(pin.count < 4 ? 0.5 : 1)
                        .accessibilityIdentifier("gettingStarted.setPin")
                    }
                    if let pinError {
                        Text(pinError).font(.caption).foregroundColor(.red)
                    }
                }
            }
        case 3:
            VStack(alignment: .leading, spacing: 8) {
                hint(String(localized: "Hand \(firstName) this phone for kid mode, or set up their own tablet with a QR code. Checked-off chores show up for you right away."))
                HStack(spacing: 12) {
                    Button { showingKidMode = true } label: { primary(String(localized: "Hand \(firstName) this phone")) }
                        .accessibilityIdentifier("gettingStarted.kidMode")
                    Button(String(localized: "Their own tablet")) { showingKidDevice = true }
                        .font(.caption)
                        .fontWeight(.semibold)
                        .foregroundColor(.choreStarPrimary)
                }
            }
        case 4:
            VStack(alignment: .leading, spacing: 8) {
                hint(String(localized: "Mornings and bedtimes go smoother with steps \(firstName) follows on their own. Start from a ready-made one."))
                Button { showingStarterRoutines = true } label: { primary(String(localized: "Pick a starter routine")) }
            }
        default:
            EmptyView()
        }
    }

    private func savePin(for kid: Child) async {
        savingPin = true
        pinError = nil
        do {
            try await manager.setChildPin(childId: kid.id, pin: pin)
            pin = ""
            Haptics.success()
        } catch {
            pinError = String(localized: "Couldn't save the PIN. Try again.")
        }
        savingPin = false
    }
}
