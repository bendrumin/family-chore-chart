import SwiftUI

struct AddEditChildView: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) var dismiss
    
    let childToEdit: Child?
    
    @State private var name: String
    @State private var age: Int
    @State private var selectedColor: String
    @State private var avatarUrl: String?
    @State private var avatarFile: String?
    @State private var avatarPhotoPath: String?
    @State private var childAccessEnabled: Bool
    @State private var childPin: String = ""
    @State private var hadPinOnOpen: Bool
    @State private var showingAvatarPicker = false
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var showingUpgradePrompt = false
    /// Set after a new kid is saved: the sheet turns into their starter chores.
    @State private var starterChild: Child?
    
    private let availableColors = [
        "red", "blue", "green", "orange", "purple", "pink",
        "yellow", "teal", "indigo", "mint", "cyan", "brown",
        "coral", "turquoise", "rose", "emerald"
    ]
    
    init(child: Child? = nil) {
        self.childToEdit = child
        _name = State(initialValue: child?.name ?? "")
        _age = State(initialValue: child?.age ?? 5)
        _selectedColor = State(initialValue: child?.avatarColor ?? "blue")
        _avatarUrl = State(initialValue: child?.avatarUrl)
        _avatarFile = State(initialValue: child?.avatarFile)
        _avatarPhotoPath = State(initialValue: child?.avatarPhotoPath)
        let hasPin = child.map { SupabaseManager.shared.childHasPin($0.id) } ?? false
        _childAccessEnabled = State(initialValue: hasPin)
        _hadPinOnOpen = State(initialValue: hasPin)
    }
    
    var isEditing: Bool {
        childToEdit != nil
    }
    
    var body: some View {
        NavigationStack {
            if let starterChild {
                StarterChoresView(child: starterChild) { dismiss() }
            } else {
                form
            }
        }
    }

    private var form: some View {
            Form {
                Section("Avatar") {
                    HStack {
                        Spacer()
                        
                        VStack(spacing: 12) {
                            // Avatar preview
                            if let photoPath = avatarPhotoPath, !photoPath.isEmpty, let editing = childToEdit {
                                // Uploaded photo — private object, so signed on demand.
                                PhotoAvatarImage(path: photoPath, child: editing, size: 100)
                            } else if let avatarUrl = avatarUrl, !avatarUrl.isEmpty {
                                let pngUrl = avatarUrl.convertDiceBearToPNG(size: 200)
                                AsyncImage(url: URL(string: pngUrl)) { phase in
                                    switch phase {
                                    case .success(let image):
                                        image
                                            .resizable()
                                            .aspectRatio(contentMode: .fill)
                                            .frame(width: 100, height: 100)
                                            .clipShape(Circle())
                                            .overlay(Circle().strokeBorder(Color.fromString(selectedColor), lineWidth: 3))
                                            .shadow(color: Color.fromString(selectedColor).opacity(0.4), radius: 8, x: 0, y: 4)
                                    case .failure(_), .empty:
                                        // Show colored circle while loading or on error
                                        Circle()
                                            .fill(Color.fromString(selectedColor))
                                            .frame(width: 100, height: 100)
                                            .overlay(
                                                Text(name.isEmpty ? "?" : String(name.prefix(2).uppercased()))
                                                    .font(.largeTitle)
                                                    .fontWeight(.bold)
                                                    .foregroundColor(.white)
                                            )
                                            .shadow(color: Color.fromString(selectedColor).opacity(0.4), radius: 8, x: 0, y: 4)
                                    @unknown default:
                                        EmptyView()
                                    }
                                }
                            } else if let avatarFile = avatarFile, !avatarFile.isEmpty {
                                // Emoji avatar
                                Circle()
                                    .fill(Color.fromString(selectedColor))
                                    .frame(width: 100, height: 100)
                                    .overlay(
                                        Text(avatarFile)
                                            .font(.system(size: 50))
                                    )
                                    .shadow(color: Color.fromString(selectedColor).opacity(0.4), radius: 8, x: 0, y: 4)
                            } else {
                                // Default color circle
                                Circle()
                                    .fill(Color.fromString(selectedColor))
                                    .frame(width: 100, height: 100)
                                    .overlay(
                                        Text(name.isEmpty ? "?" : String(name.prefix(2).uppercased()))
                                            .font(.largeTitle)
                                            .fontWeight(.bold)
                                            .foregroundColor(.white)
                                    )
                                    .shadow(color: Color.fromString(selectedColor).opacity(0.4), radius: 8, x: 0, y: 4)
                            }
                            
                            // Choose avatar button
                            Button(action: {
                                showingAvatarPicker = true
                            }) {
                                HStack {
                                    Image(systemName: "photo.circle.fill")
                                    Text("Choose Avatar")
                                }
                                .font(.subheadline)
                                .fontWeight(.semibold)
                                .foregroundColor(.choreStarPrimary)
                                .padding(.horizontal, 16)
                                .padding(.vertical, 8)
                                .background(Color.choreStarPrimary.opacity(0.1))
                                .cornerRadius(12)
                            }
                        }
                        
                        Spacer()
                    }
                    .padding(.vertical, 8)
                }
                
                Section("Child Information") {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Name")
                            .font(.subheadline)
                            .fontWeight(.semibold)
                            .foregroundColor(.choreStarTextSecondary)
                        
                        TextField("Enter name", text: $name)
                            .textFieldStyle(.roundedBorder)
                    }
                    
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Age")
                            .font(.subheadline)
                            .fontWeight(.semibold)
                            .foregroundColor(.choreStarTextSecondary)
                        
                        Stepper("\(age) years old", value: $age, in: 1...18)
                    }
                }
                
                Section("Avatar Color") {
                    LazyVGrid(columns: [
                        GridItem(.adaptive(minimum: 60))
                    ], spacing: 12) {
                        ForEach(availableColors, id: \.self) { colorName in
                            ColorOption(
                                colorName: colorName,
                                isSelected: selectedColor == colorName,
                                onTap: { selectedColor = colorName }
                            )
                        }
                    }
                    .padding(.vertical, 8)
                }
                
                if isEditing {
                    Section("Kid Login") {
                        Toggle("Enable Kid Login", isOn: $childAccessEnabled)
                            .tint(.choreStarPrimary)

                        if childAccessEnabled {
                            VStack(alignment: .leading, spacing: 8) {
                                Text("PIN (4-6 digits)")
                                    .font(.subheadline)
                                    .fontWeight(.semibold)
                                    .foregroundColor(.choreStarTextSecondary)

                                SecureField(hadPinOnOpen ? "Enter new PIN to change it" : "Enter 4-6 digit PIN", text: $childPin)
                                    .keyboardType(.numberPad)
                                    .textFieldStyle(.roundedBorder)
                                    .onChange(of: childPin) { _, newValue in
                                        childPin = String(newValue.filter(\.isNumber).prefix(6))
                                    }

                                Text(hadPinOnOpen && childPin.isEmpty
                                     ? "A PIN is already set. Leave blank to keep it."
                                     : "This PIN lets \(name.isEmpty ? "your child" : name) log in to their own chore view")
                                    .font(.caption)
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                        }
                    }
                }
                
                if let errorMessage = errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundColor(.red)
                            .font(.caption)
                    }
                }
            }
            .navigationTitle(isEditing ? "Edit Child" : "Add Child")
            .navigationBarTitleDisplayMode(.inline)
            .sheet(isPresented: $showingAvatarPicker) {
                AvatarPickerView(onSelect: { url, file in
                    avatarUrl = url.isEmpty ? nil : url
                    avatarFile = file.isEmpty ? nil : file
                }, childId: childToEdit?.id, onPhotoUploaded: {
                    // uploadChildAvatar already wrote the row and refreshed
                    // manager.children, so read the real path back rather than
                    // inventing one locally.
                    if let id = childToEdit?.id {
                        avatarPhotoPath = manager.children.first(where: { $0.id == id })?.avatarPhotoPath
                    }
                    avatarUrl = nil
                    avatarFile = nil
                })
            }
            // Fallback: Add Child opens the paywall before this form at the
            // cap, but the count can change while the form is open.
            .sheet(isPresented: $showingUpgradePrompt) {
                PaywallView.childLimit(manager.childLimit)
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
                
                ToolbarItem(placement: .confirmationAction) {
                    Button(isEditing ? "Save" : "Add") {
                        saveChild()
                    }
                    .disabled(name.isEmpty || isSaving)
                    .fontWeight(.semibold)
                }
            }
    }
    
    private func saveChild() {
        if !isEditing && manager.children.count >= manager.childLimit {
            showingUpgradePrompt = true
            return
        }
        
        isSaving = true
        errorMessage = nil
        
        let before = Set(manager.children.map(\.id))
        Task {
            do {
                if let child = childToEdit {
                    // Update existing child
                    try await manager.updateChild(
                        childId: child.id,
                        name: name,
                        age: age,
                        avatarColor: selectedColor,
                        avatarUrl: avatarUrl,
                        avatarFile: avatarFile
                    )

                    if childAccessEnabled {
                        if childPin.count >= 4 {
                            try await manager.setChildPin(childId: child.id, pin: childPin)
                        } else if !hadPinOnOpen {
                            throw NSError(domain: "AddEditChildView", code: -1, userInfo: [NSLocalizedDescriptionKey: "Enter a 4-6 digit PIN to enable kid login"])
                        }
                        // Toggle on with an existing PIN and empty field: keep current PIN
                    } else if hadPinOnOpen {
                        try await manager.removeChildPin(childId: child.id)
                    }
                } else {
                    // Create new child
                    try await manager.createChild(
                        name: name,
                        age: age,
                        avatarColor: selectedColor,
                        avatarUrl: avatarUrl,
                        avatarFile: avatarFile
                    )
                }

                await MainActor.run {
                    // A new kid goes straight to three starter chores, where
                    // most new families used to stop (StarterChoresView).
                    if !isEditing, let added = manager.children.first(where: { !before.contains($0.id) }) {
                        starterChild = added
                    } else {
                        dismiss()
                    }
                }
            } catch {
                await MainActor.run {
                    errorMessage = "Error: \(error.localizedDescription)"
                    isSaving = false
                }
            }
        }
    }
}

struct ColorOption: View {
    let colorName: String
    let isSelected: Bool
    let onTap: () -> Void
    
    var body: some View {
        Button(action: onTap) {
            ZStack {
                Circle()
                    .fill(
                        LinearGradient(
                            colors: [Color.fromString(colorName), Color.fromString(colorName).opacity(0.7)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: 50, height: 50)
                    .shadow(color: Color.fromString(colorName).opacity(0.4), radius: 6, x: 0, y: 3)
                
                if isSelected {
                    Circle()
                        .strokeBorder(Color.white, lineWidth: 3)
                        .frame(width: 50, height: 50)
                    
                    Circle()
                        .strokeBorder(Color.choreStarPrimary, lineWidth: 3)
                        .frame(width: 58, height: 58)
                    
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 20))
                        .foregroundColor(.white)
                        .shadow(color: .black.opacity(0.3), radius: 2, x: 0, y: 1)
                }
            }
            .scaleEffect(isSelected ? 1.1 : 1.0)
            .animation(.spring(response: 0.3, dampingFraction: 0.6), value: isSelected)
        }
        .buttonStyle(PlainButtonStyle())
    }
}

#Preview {
    AddEditChildView()
        .environmentObject(SupabaseManager.shared)
}

#Preview("Edit Mode") {
    AddEditChildView(
        child: Child(
            id: UUID(),
            name: "Emma",
            age: 8,
            avatarColor: "pink",
            avatarUrl: nil,
            avatarFile: nil,
            avatarPhotoPath: nil,
            userId: UUID(),
            createdAt: Date(),
            updatedAt: Date()
        )
    )
    .environmentObject(SupabaseManager.shared)
}

